import { defaultUserCar, defaultUserSettings } from '../constants/app'

const AUTH_TOKEN_KEY = 'parking-auth-token'

function scopedKey(key, scope = '') {
  return scope ? `${key}:${scope}` : key
}

export function getClientId() {
  const stored = localStorage.getItem('parking-client-id')
  if (stored) {
    return stored
  }

  const generated =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `client-${Date.now()}-${Math.floor(Math.random() * 100000)}`
  localStorage.setItem('parking-client-id', generated)
  return generated
}

export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY) || ''
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token)
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY)
  }
}

export function getInitialDriverName() {
  const stored = localStorage.getItem('parking-driver-name')
  if (stored) {
    return stored
  }

  const generated = `Conductor ${Math.floor(100 + Math.random() * 899)}`
  localStorage.setItem('parking-driver-name', generated)
  return generated
}

export function getSavedParking(scope = '') {
  try {
    return JSON.parse(localStorage.getItem(scopedKey('parking-saved-place', scope)))
  } catch {
    return null
  }
}

export function setSavedParking(savedParking, scope = '') {
  const key = scopedKey('parking-saved-place', scope)

  if (savedParking) {
    localStorage.setItem(key, JSON.stringify(savedParking))
  } else {
    localStorage.removeItem(key)
  }
}

export function getFavoriteParkingIds(scope = '') {
  try {
    const stored = JSON.parse(localStorage.getItem(scopedKey('parking-favorite-ids', scope)))
    return Array.isArray(stored) ? stored.filter(Boolean) : []
  } catch {
    return []
  }
}

export function setFavoriteParkingIds(ids, scope = '') {
  localStorage.setItem(
    scopedKey('parking-favorite-ids', scope),
    JSON.stringify(Array.isArray(ids) ? ids.filter(Boolean) : []),
  )
}

export function getUserSettings() {
  try {
    return {
      ...defaultUserSettings,
      ...JSON.parse(localStorage.getItem('parking-user-settings')),
    }
  } catch {
    return defaultUserSettings
  }
}

export function getUserCar() {
  try {
    return {
      ...defaultUserCar,
      ...JSON.parse(localStorage.getItem('parking-user-car')),
    }
  } catch {
    return defaultUserCar
  }
}
