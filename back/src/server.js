require('dotenv').config()

const express = require('express')
const cors = require('cors')
const http = require('http')
const { randomUUID } = require('crypto')
const { Server } = require('socket.io')
const { municipalities, parkings, rooms, seedMessages } = require('./data/demoData')
const { connectDatabase, getDatabaseStatus } = require('./db/mongo')
const { moderateMessage } = require('./services/moderation')
const { fetchMadridParkings, distanceInKm } = require('./services/madridParking')
const { resolveMadridSearchLocation } = require('./services/madridGeocode')
const {
  getAuthenticatedProfile,
  loginUser,
  registerUser,
  requireAdmin,
  requireAuth,
} = require('./services/auth')
const {
  approveMessage,
  createChatMessage,
  getModerationQueue,
  getRoomMessages,
  rejectMessage,
  seedChatMessages,
} = require('./services/chatStore')
const { getProfile, getProfileById, updateProfile, updateProfileById } = require('./services/userStore')

const app = express()
const server = http.createServer(app)
const port = Number(process.env.PORT || 4000)

function normalizeOrigin(value) {
  const origin = String(value || '').trim().replace(/\/+$/, '')

  if (!origin) {
    return ''
  }

  return /^https?:\/\//i.test(origin) ? origin : `https://${origin}`
}

function splitOrigins(value) {
  return String(value || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean)
}

const allowedOrigins = new Set([
  ...splitOrigins(process.env.FRONTEND_URL || 'http://localhost:5173'),
  ...splitOrigins(process.env.FRONTEND_URLS),
  'https://front-end-production-fe8a.up.railway.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

function corsOrigin(origin, callback) {
  const isLocalVite =
    typeof origin === 'string' && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)

  if (!origin || allowedOrigins.has(normalizeOrigin(origin)) || isLocalVite) {
    callback(null, true)
    return
  }

  callback(new Error('Origen no permitido por CORS'))
}

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
  },
})

app.use(cors({ origin: corsOrigin }))
app.use(express.json())

function toNumber(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function enrichDemoParkings(query) {
  const lat = toNumber(query.lat, null)
  const lng = toNumber(query.lng, null)

  return parkings.map((parking) => ({
    ...parking,
    capacity: parking.totalPlaces,
    distanceKm:
      Number.isFinite(lat) && Number.isFinite(lng)
        ? distanceInKm({ lat, lng }, { lat: parking.lat, lng: parking.lng })
        : null,
    source: 'Respaldo local Madrid',
    sourceUrl: '',
    sourceDetail: 'Datos de ejemplo de Madrid usados solo como respaldo cuando la API oficial no responde.',
  }))
}

function filterParkings(items, query) {
  const type = query.type || 'all'
  const maxPrice = toNumber(query.maxPrice, Number.POSITIVE_INFINITY)
  const minPlaces = toNumber(query.minPlaces, 0)
  const search = String(query.search || '').trim().toLowerCase()
  const required = ['covered', 'electric', 'security', 'open24h'].filter(
    (key) => query[key] === 'true',
  )

  return items.filter((parking) => {
    const matchesType = type === 'all' || parking.type === type
    const matchesPrice =
      parking.pricePerHour === null ||
      parking.pricePerHour === undefined ||
      parking.pricePerHour <= maxPrice
    const matchesPlaces =
      minPlaces === 0 || (parking.freePlaces !== null && Number(parking.freePlaces) >= minPlaces)
    const matchesRequired = required.every((key) => parking[key])
    const matchesSearch =
      !search ||
      [parking.name, parking.address, parking.district, parking.neighborhood, parking.province]
        .join(' ')
        .toLowerCase()
        .includes(search)

    return matchesType && matchesPrice && matchesPlaces && matchesRequired && matchesSearch
  })
}

function roomLabel(room) {
  if (room.roomType === 'municipality') {
    return `${room.community} / ${room.municipality} / Canal municipal`
  }

  return `${room.community} / ${room.municipality || room.province} / ${room.district} / ${room.neighborhood}`
}

function publicQueueItem(item) {
  const room = rooms.find((candidate) => candidate.roomId === item.roomId)
  return {
    id: item.id,
    roomId: item.roomId,
    roomName: room ? roomLabel(room) : item.roomId,
    user: item.user,
    text: item.text,
    status: item.status,
    createdAt: item.createdAt,
    moderation: item.moderation,
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'parking-finder-api',
    database: getDatabaseStatus(),
    aiModeration: process.env.AI_MODERATION_ENABLED === 'true' && Boolean(process.env.OPENAI_API_KEY),
  })
})

app.get('/api/parkings', async (req, res) => {
  let source = 'Ayuntamiento de Madrid'
  let sourceWarning = null
  let rawResults = []
  const searchLocation = await resolveMadridSearchLocation(req.query.search)
  const parkingQuery = searchLocation
    ? {
        ...req.query,
        lat: String(searchLocation.lat),
        lng: String(searchLocation.lng),
        search: '',
      }
    : req.query

  try {
    rawResults = await fetchMadridParkings(parkingQuery)
  } catch (error) {
    source = 'Respaldo local Madrid'
    sourceWarning = 'No se pudo consultar la API oficial de Madrid. Mostrando datos de respaldo.'
    rawResults = enrichDemoParkings(parkingQuery)
  }

  if (rawResults.length === 0) {
    source = 'Respaldo local Madrid'
    sourceWarning = 'No se encontraron parkings oficiales en esta zona. Mostrando datos de respaldo.'
    rawResults = enrichDemoParkings(parkingQuery)
  }

  const results = filterParkings(rawResults, parkingQuery).sort((a, b) => {
    if (Number.isFinite(a.distanceKm) && Number.isFinite(b.distanceKm)) {
      return a.distanceKm - b.distanceKm
    }

    return b.reliability - a.reliability
  })

  res.json({
    source,
    sourceWarning,
    searchLocation,
    results,
  })
})

app.get('/api/rooms', (req, res) => {
  const communities = [...new Map(rooms.map((room) => [room.communityId, {
    id: room.communityId,
    name: room.community,
  }])).values()]

  res.json({ communities, municipalities, rooms })
})

app.post('/api/auth/register', async (req, res) => {
  try {
    const result = await registerUser(req.body)
    res.status(201).json(result)
  } catch (error) {
    res.status(error.statusCode || 503).json({ error: error.message || 'No se pudo registrar' })
  }
})

app.post('/api/auth/login', async (req, res) => {
  try {
    const result = await loginUser(req.body)
    res.json(result)
  } catch (error) {
    res.status(error.statusCode || 503).json({ error: error.message || 'No se pudo iniciar sesion' })
  }
})

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const profile = await getProfileById(req.auth.userId)
    if (!profile) {
      res.status(404).json({ error: 'Usuario no encontrado' })
      return
    }

    res.json({ profile })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

app.get('/api/users/me', requireAuth, async (req, res) => {
  try {
    const profile = await getProfileById(req.auth.userId)
    if (!profile) {
      res.status(404).json({ error: 'Usuario no encontrado' })
      return
    }

    res.json({ profile })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

app.put('/api/users/me', requireAuth, async (req, res) => {
  try {
    const profile = await updateProfileById(req.auth.userId, req.body)
    res.json({ profile })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

app.patch('/api/users/me/parking', requireAuth, async (req, res) => {
  try {
    const profile = await updateProfileById(req.auth.userId, {
      favoriteParkingIds: req.body.favoriteParkingIds,
      savedParking: req.body.savedParking,
    })
    res.json({ profile })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

app.get('/api/users/:clientId', async (req, res) => {
  try {
    const profile = await getProfile(req.params.clientId)
    res.json({ profile })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

app.put('/api/users/:clientId', async (req, res) => {
  try {
    const profile = await updateProfile(req.params.clientId, req.body)
    res.json({ profile })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

app.patch('/api/users/:clientId/parking', async (req, res) => {
  try {
    const profile = await updateProfile(req.params.clientId, {
      favoriteParkingIds: req.body.favoriteParkingIds,
      savedParking: req.body.savedParking,
    })
    res.json({ profile })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token || ''
  const authProfile = await getAuthenticatedProfile(token)

  if (!authProfile) {
    next(new Error('Sesion requerida'))
    return
  }

  socket.authProfile = authProfile
  next()
})

app.get('/api/chat/:roomId/messages', async (req, res) => {
  try {
    const messages = await getRoomMessages(req.params.roomId)
    res.json({ messages })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible', messages: [] })
  }
})

app.get('/api/moderation/queue', requireAuth, requireAdmin, async (req, res) => {
  try {
    const items = await getModerationQueue()
    res.json({ items: items.map(publicQueueItem) })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible', items: [] })
  }
})

app.post('/api/moderation/:id/approve', requireAuth, requireAdmin, async (req, res) => {
  try {
    const item = await approveMessage(req.params.id)
    if (!item) {
      res.status(404).json({ error: 'Mensaje no encontrado' })
      return
    }

    io.to(item.roomId).emit('chat_message', item)
    io.emit('moderation_queue_updated')
    res.json({ item: publicQueueItem(item) })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

app.post('/api/moderation/:id/reject', requireAuth, requireAdmin, async (req, res) => {
  try {
    const item = await rejectMessage(req.params.id)
    if (!item) {
      res.status(404).json({ error: 'Mensaje no encontrado' })
      return
    }

    io.emit('moderation_queue_updated')
    res.json({ item: publicQueueItem(item) })
  } catch (error) {
    res.status(503).json({ error: 'Base de datos no disponible' })
  }
})

io.on('connection', (socket) => {
  socket.on('join_room', ({ roomId }) => {
    if (rooms.some((room) => room.roomId === roomId)) {
      socket.join(roomId)
    }
  })

  socket.on('leave_room', ({ roomId }) => {
    socket.leave(roomId)
  })

  socket.on('chat_message', async (payload = {}) => {
    try {
      const room = rooms.find((candidate) => candidate.roomId === payload.roomId)
      const text = String(payload.text || '').trim()
      const user = socket.authProfile?.username

      if (!room) {
        socket.emit('moderation_notice', {
          status: 'blocked',
          message: 'Sala no valida',
        })
        return
      }

      if (!user) {
        socket.emit('moderation_notice', {
          status: 'blocked',
          message: 'Sesion requerida',
        })
        return
      }

      const moderation = await moderateMessage(text)
      const message = {
        id: randomUUID(),
        roomId: room.roomId,
        user,
        text,
        status: moderation.status === 'approved' ? 'approved' : 'review',
        createdAt: new Date().toISOString(),
        moderation,
      }

      if (moderation.status === 'approved') {
        const createdMessage = await createChatMessage(message)
        io.to(room.roomId).emit('chat_message', createdMessage)
        return
      }

      if (moderation.status === 'blocked') {
        socket.emit('moderation_notice', {
          status: 'blocked',
          message: 'Mensaje bloqueado por moderacion',
          reasons: moderation.reasons,
        })
        return
      }

      await createChatMessage(message)
      socket.emit('moderation_notice', {
        status: moderation.status,
        message: 'Mensaje enviado a revision',
        reasons: moderation.reasons,
      })
      io.emit('moderation_queue_updated')
    } catch (error) {
      socket.emit('moderation_notice', {
        status: 'blocked',
        message: 'Base de datos no disponible',
      })
    }
  })
})

async function startServer() {
  const connected = await connectDatabase()

  if (connected) {
    await seedChatMessages(seedMessages)
  }

  server.listen(port, () => {
    console.log(`Parking API escuchando en http://localhost:${port}`)
  })
}

startServer().catch((error) => {
  console.error(`No se pudo iniciar la API: ${error.message}`)
  process.exit(1)
})
