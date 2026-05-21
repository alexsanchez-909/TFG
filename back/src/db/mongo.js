const mongoose = require('mongoose')

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/ParKing'
const DEFAULT_MONGODB_DB_NAME = 'ParKing'

let connectionPromise = null
let lastConnectionError = null

function isMongoRequired() {
  return process.env.MONGODB_REQUIRED === 'true'
}

function getMongoUri() {
  const configuredUri = process.env.MONGODB_URI
  const aliasUri = process.env._uri || process.env.MONGO_URI || process.env.MONGO_URL
  const configuredUriIsLocal =
    !configuredUri || /mongodb:\/\/(127\.0\.0\.1|localhost):27017\/?/i.test(configuredUri)

  if (configuredUri && !configuredUriIsLocal) {
    return configuredUri
  }

  return aliasUri || configuredUri || DEFAULT_MONGODB_URI
}

function getMongoDbName() {
  return process.env.MONGODB_DB_NAME || DEFAULT_MONGODB_DB_NAME
}

function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  }

  return {
    status: states[mongoose.connection.readyState] || 'unknown',
    connected: mongoose.connection.readyState === 1,
    name: mongoose.connection.name || getMongoDbName(),
    required: isMongoRequired(),
    error: lastConnectionError?.message || null,
  }
}

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return true
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(getMongoUri(), {
        dbName: getMongoDbName(),
        serverSelectionTimeoutMS: Number(process.env.MONGODB_TIMEOUT_MS || 5000),
      })
      .then(() => {
        lastConnectionError = null
        console.log(`MongoDB conectado: ${mongoose.connection.name}`)
        return true
      })
      .catch((error) => {
        lastConnectionError = error
        connectionPromise = null

        if (isMongoRequired()) {
          throw error
        }

        console.warn(`MongoDB no disponible: ${error.message}`)
        return false
      })
  }

  return connectionPromise
}

module.exports = {
  connectDatabase,
  getDatabaseStatus,
}
