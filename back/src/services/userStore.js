const UserProfile = require('../models/UserProfile')

const DEFAULT_USER_SETTINGS = {
  notifyMessages: true,
  shareLocation: false,
  autoSavePlace: false,
  aiModerationHints: true,
  routeMode: 'walking',
  maxWalkingMinutes: 12,
}

function cleanClientId(clientId) {
  return String(clientId || '').trim().slice(0, 80)
}

function cleanUsername(username) {
  return String(username || '').trim().slice(0, 40)
}

function getUsernameKey(username) {
  return cleanUsername(username).toLowerCase()
}

function cleanEmail(email) {
  return String(email || '').trim().toLowerCase().slice(0, 160)
}

function cleanDriverName(driverName) {
  return String(driverName || 'Conductor anonimo').trim().slice(0, 40) || 'Conductor anonimo'
}

function cleanRole(role) {
  return role === 'admin' ? 'admin' : 'user'
}

function hasAccountEmail(profile) {
  return Boolean(cleanEmail(profile?.email))
}

function cleanFavoriteParkingIds(ids) {
  return Array.isArray(ids)
    ? [...new Set(ids.map((id) => String(id || '').trim()).filter(Boolean))]
    : []
}

function cleanSavedParking(savedParking) {
  if (!savedParking || typeof savedParking !== 'object') {
    return null
  }

  const lat = Number(savedParking.lat)
  const lng = Number(savedParking.lng)

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null
  }

  return {
    id: String(savedParking.id || '').slice(0, 120),
    name: String(savedParking.name || 'Plaza guardada').slice(0, 160),
    address: String(savedParking.address || 'Madrid').slice(0, 220),
    lat,
    lng,
    savedAt: savedParking.savedAt || new Date().toISOString(),
  }
}

function cleanCar(car) {
  if (!car || typeof car !== 'object') {
    return null
  }

  const cleaned = {
    brand: String(car.brand || '').trim().slice(0, 40),
    model: String(car.model || '').trim().slice(0, 60),
    licensePlate: String(car.licensePlate || '').trim().toUpperCase().slice(0, 16),
  }

  return cleaned.brand || cleaned.model || cleaned.licensePlate ? cleaned : null
}

function cleanUserSettings(settings) {
  const incoming = settings && typeof settings === 'object' ? settings : {}

  return {
    ...DEFAULT_USER_SETTINGS,
    notifyMessages: Boolean(incoming.notifyMessages ?? DEFAULT_USER_SETTINGS.notifyMessages),
    shareLocation: Boolean(incoming.shareLocation ?? DEFAULT_USER_SETTINGS.shareLocation),
    autoSavePlace: Boolean(incoming.autoSavePlace ?? DEFAULT_USER_SETTINGS.autoSavePlace),
    aiModerationHints: Boolean(
      incoming.aiModerationHints ?? DEFAULT_USER_SETTINGS.aiModerationHints,
    ),
    routeMode: ['walking', 'fastest', 'accessible'].includes(incoming.routeMode)
      ? incoming.routeMode
      : DEFAULT_USER_SETTINGS.routeMode,
    maxWalkingMinutes: Math.max(
      2,
      Math.min(60, Number(incoming.maxWalkingMinutes) || DEFAULT_USER_SETTINGS.maxWalkingMinutes),
    ),
  }
}

function toPublicProfile(profile) {
  if (!profile) {
    return null
  }

  const raw = typeof profile.toObject === 'function' ? profile.toObject() : profile

  return {
    id: String(raw._id || raw.id || ''),
    clientId: raw.clientId,
    username: raw.username || '',
    email: raw.email || '',
    role: cleanRole(raw.role),
    authenticated: Boolean(raw.email),
    driverName: raw.email ? raw.username : raw.driverName,
    userSettings: cleanUserSettings(raw.userSettings),
    favoriteParkingIds: cleanFavoriteParkingIds(raw.favoriteParkingIds),
    savedParking: cleanSavedParking(raw.savedParking),
    car: cleanCar(raw.car),
    updatedAt: raw.updatedAt instanceof Date ? raw.updatedAt.toISOString() : raw.updatedAt,
  }
}

async function getOrCreateProfile(clientId, defaults = {}) {
  const cleanId = cleanClientId(clientId)
  if (!cleanId) {
    throw new Error('clientId requerido')
  }

  const existingProfile = await UserProfile.findOne({ clientId: cleanId })
  if (hasAccountEmail(existingProfile)) {
    return null
  }

  const profile = await UserProfile.findOneAndUpdate(
    { clientId: cleanId },
    {
      $setOnInsert: {
        clientId: cleanId,
        driverName: cleanDriverName(defaults.driverName),
        userSettings: cleanUserSettings(defaults.userSettings),
        favoriteParkingIds: cleanFavoriteParkingIds(defaults.favoriteParkingIds),
        savedParking: cleanSavedParking(defaults.savedParking),
        car: cleanCar(defaults.car),
      },
    },
    { new: true, upsert: true },
  )

  return toPublicProfile(profile)
}

async function getProfile(clientId) {
  const cleanId = cleanClientId(clientId)
  if (!cleanId) {
    throw new Error('clientId requerido')
  }

  const profile = await UserProfile.findOne({ clientId: cleanId })
  if (hasAccountEmail(profile)) {
    return null
  }

  return toPublicProfile(profile)
}

async function getProfileById(id) {
  const profile = await UserProfile.findById(id)
  return toPublicProfile(profile)
}

async function updateProfile(clientId, patch = {}) {
  const cleanId = cleanClientId(clientId)
  if (!cleanId) {
    throw new Error('clientId requerido')
  }

  const updates = {}

  if ('driverName' in patch) {
    updates.driverName = cleanDriverName(patch.driverName)
  }

  if ('userSettings' in patch) {
    updates.userSettings = cleanUserSettings(patch.userSettings)
  }

  if ('favoriteParkingIds' in patch) {
    updates.favoriteParkingIds = cleanFavoriteParkingIds(patch.favoriteParkingIds)
  }

  if ('savedParking' in patch) {
    updates.savedParking = cleanSavedParking(patch.savedParking)
  }

  if ('car' in patch) {
    updates.car = cleanCar(patch.car)
  }

  const existingProfile = await UserProfile.findOne({ clientId: cleanId })
  if (hasAccountEmail(existingProfile)) {
    return null
  }

  const profile = await UserProfile.findOneAndUpdate(
    { clientId: cleanId },
    {
      $set: updates,
      $setOnInsert: {
        clientId: cleanId,
        driverName: cleanDriverName(patch.driverName),
      },
    },
    { new: true, upsert: true },
  )

  return toPublicProfile(profile)
}

async function updateProfileById(id, patch = {}) {
  const updates = {}

  if ('userSettings' in patch) {
    updates.userSettings = cleanUserSettings(patch.userSettings)
  }

  if ('favoriteParkingIds' in patch) {
    updates.favoriteParkingIds = cleanFavoriteParkingIds(patch.favoriteParkingIds)
  }

  if ('savedParking' in patch) {
    updates.savedParking = cleanSavedParking(patch.savedParking)
  }

  if ('car' in patch) {
    updates.car = cleanCar(patch.car)
  }

  const profile = await UserProfile.findByIdAndUpdate(id, { $set: updates }, { new: true })
  return toPublicProfile(profile)
}

module.exports = {
  DEFAULT_USER_SETTINGS,
  cleanClientId,
  cleanDriverName,
  cleanCar,
  cleanEmail,
  cleanFavoriteParkingIds,
  cleanRole,
  cleanSavedParking,
  cleanUserSettings,
  cleanUsername,
  getUsernameKey,
  getProfile,
  getProfileById,
  getOrCreateProfile,
  updateProfile,
  updateProfileById,
  toPublicProfile,
}
