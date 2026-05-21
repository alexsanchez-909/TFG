const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const UserProfile = require('../models/UserProfile')
const {
  cleanCar,
  cleanDriverName,
  cleanEmail,
  cleanFavoriteParkingIds,
  cleanRole,
  cleanSavedParking,
  cleanUserSettings,
  cleanUsername,
  getUsernameKey,
  toPublicProfile,
} = require('./userStore')

const TOKEN_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

function getJwtSecret() {
  return process.env.JWT_SECRET || 'parking-dev-secret-change-me'
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function validatePassword(password) {
  return String(password || '').length >= 8
}

function getAdminEmailSet() {
  return new Set(
    String(process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((email) => cleanEmail(email))
      .filter(Boolean),
  )
}

function getRoleForEmail(email) {
  return getAdminEmailSet().has(cleanEmail(email)) ? 'admin' : 'user'
}

function signToken(profile) {
  return jwt.sign(
    {
      sub: String(profile._id),
      email: profile.email,
      role: cleanRole(profile.role),
    },
    getJwtSecret(),
    { expiresIn: TOKEN_EXPIRES_IN },
  )
}

async function getAuthenticatedProfile(token) {
  if (!token) {
    return null
  }

  try {
    const payload = jwt.verify(token, getJwtSecret())
    const profile = await UserProfile.findById(payload.sub).select('username email role')

    if (!profile?.email) {
      return null
    }

    return {
      userId: String(profile._id),
      username: cleanUsername(profile.username) || cleanEmail(profile.email),
      email: cleanEmail(profile.email),
      role: cleanRole(profile.role),
    }
  } catch {
    return null
  }
}

async function registerUser(payload = {}) {
  const username = cleanUsername(payload.username)
  const usernameKey = getUsernameKey(username)
  const email = cleanEmail(payload.email)
  const password = String(payload.password || '')

  if (username.length < 3) {
    const error = new Error('El nombre de usuario debe tener al menos 3 caracteres')
    error.statusCode = 400
    throw error
  }

  if (!validateEmail(email)) {
    const error = new Error('Correo no valido')
    error.statusCode = 400
    throw error
  }

  if (!validatePassword(password)) {
    const error = new Error('La contrasena debe tener al menos 8 caracteres')
    error.statusCode = 400
    throw error
  }

  const existing = await UserProfile.findOne({
    $or: [{ email }, { usernameKey }],
  })

  if (existing) {
    const error = new Error('Ya existe un usuario con ese correo o nombre')
    error.statusCode = 409
    throw error
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const defaults = {
    username,
    usernameKey,
    email,
    passwordHash,
    role: getRoleForEmail(email),
    driverName: cleanDriverName(username),
    userSettings: cleanUserSettings(payload.userSettings),
    favoriteParkingIds: cleanFavoriteParkingIds(payload.favoriteParkingIds),
    savedParking: cleanSavedParking(payload.savedParking),
    car: cleanCar(payload.car),
  }

  const profile = await UserProfile.create(defaults)

  return {
    token: signToken(profile),
    profile: toPublicProfile(profile),
  }
}

async function loginUser(payload = {}) {
  const email = cleanEmail(payload.email)
  const password = String(payload.password || '')

  if (!validateEmail(email) || !password) {
    const error = new Error('Credenciales no validas')
    error.statusCode = 401
    throw error
  }

  const profile = await UserProfile.findOne({ email }).select('+passwordHash')
  const matches = profile ? await bcrypt.compare(password, profile.passwordHash || '') : false

  if (!matches) {
    const error = new Error('Credenciales no validas')
    error.statusCode = 401
    throw error
  }

  const envRole = getRoleForEmail(email)
  const updates = {}

  if (envRole === 'admin' && profile.role !== 'admin') {
    updates.role = 'admin'
  }

  const sessionProfile = profile.clientId || Object.keys(updates).length
    ? await UserProfile.findByIdAndUpdate(
        profile._id,
        {
          $set: updates,
          $unset: { clientId: '' },
        },
        { new: true },
      )
    : profile

  return {
    token: signToken(sessionProfile),
    profile: toPublicProfile(sessionProfile),
  }
}

function requireAuth(req, res, next) {
  const header = req.get('Authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''

  if (!token) {
    res.status(401).json({ error: 'Sesion requerida' })
    return
  }

  try {
    const payload = jwt.verify(token, getJwtSecret())
    req.auth = {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
    }
    next()
  } catch {
    res.status(401).json({ error: 'Sesion no valida' })
  }
}

async function requireAdmin(req, res, next) {
  try {
    const profile = await UserProfile.findById(req.auth?.userId).select('role email')
    const role = profile ? cleanRole(profile.role) : 'user'

    if (role !== 'admin') {
      res.status(403).json({ error: 'Permisos de administrador requeridos' })
      return
    }

    req.auth.role = 'admin'
    next()
  } catch {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
}

module.exports = {
  getAuthenticatedProfile,
  loginUser,
  registerUser,
  requireAdmin,
  requireAuth,
}
