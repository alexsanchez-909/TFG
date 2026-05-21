const { madridSearchPlaces } = require('../data/madridSearchPlaces')

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const CACHE_MS = 24 * 60 * 60 * 1000
const geocodeCache = new Map()

const MADRID_BOUNDS = {
  north: 40.6437,
  south: 40.3121,
  east: -3.5179,
  west: -3.8889,
}

function cleanText(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalize(value) {
  return cleanText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function toNumber(value, fallback = null) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function isInsideMadrid(lat, lng) {
  return lat >= MADRID_BOUNDS.south &&
    lat <= MADRID_BOUNDS.north &&
    lng >= MADRID_BOUNDS.west &&
    lng <= MADRID_BOUNDS.east
}

function publicPlace(place, source = 'local') {
  return {
    label: place.label,
    type: place.type,
    lat: place.lat,
    lng: place.lng,
    source,
  }
}

function getPlaceNames(place) {
  return [place.label, ...(place.aliases || [])].map(normalize).filter(Boolean)
}

function scorePlace(place, query) {
  const names = getPlaceNames(place)
  if (!names.length) {
    return 0
  }

  if (names.some((name) => name === query)) {
    return 100
  }

  if (names.some((name) => query.includes(name) && name.length >= 4)) {
    return 90
  }

  if (query.length >= 4 && names.some((name) => name.startsWith(query))) {
    return 80
  }

  if (query.length >= 4 && names.some((name) => name.includes(query))) {
    return 65
  }

  const tokens = query.split(' ').filter((token) => token.length > 2)
  if (tokens.length && names.some((name) => tokens.every((token) => name.includes(token)))) {
    return 60
  }

  return 0
}

function resolveLocalMadridPlace(query) {
  const normalizedQuery = normalize(query)
  if (normalizedQuery.length < 3) {
    return null
  }

  const matches = madridSearchPlaces
    .map((place) => ({ place, score: scorePlace(place, normalizedQuery) }))
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score)

  return matches[0] ? publicPlace(matches[0].place) : null
}

function getCache(key) {
  const cached = geocodeCache.get(key)
  if (!cached || cached.expiresAt <= Date.now()) {
    geocodeCache.delete(key)
    return { hit: false, value: null }
  }

  return { hit: true, value: cached.value }
}

function setCache(key, value) {
  geocodeCache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_MS,
  })
}

async function fetchNominatim(query) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    limit: '1',
    addressdetails: '1',
    bounded: '1',
    countrycodes: 'es',
    viewbox: `${MADRID_BOUNDS.west},${MADRID_BOUNDS.north},${MADRID_BOUNDS.east},${MADRID_BOUNDS.south}`,
    q: `${cleanText(query)}, Madrid, Spain`,
  })
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4000)

  try {
    const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ParKing-TFG/1.0',
      },
    })

    if (!response.ok) {
      return null
    }

    const results = await response.json()
    const result = Array.isArray(results) ? results[0] : null
    const lat = toNumber(result?.lat)
    const lng = toNumber(result?.lon)

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !isInsideMadrid(lat, lng)) {
      return null
    }

    const label = cleanText(result.name || result.display_name?.split(',')[0] || query)
    return {
      label,
      type: result.type === 'road' ? 'Calle' : 'Zona',
      lat,
      lng,
      source: 'nominatim',
    }
  } finally {
    clearTimeout(timeout)
  }
}

async function resolveMadridSearchLocation(query) {
  const cleanQuery = cleanText(query)
  const normalizedQuery = normalize(cleanQuery)

  if (normalizedQuery.length < 3) {
    return null
  }

  const localPlace = resolveLocalMadridPlace(cleanQuery)
  if (localPlace) {
    return localPlace
  }

  const cached = getCache(normalizedQuery)
  if (cached.hit) {
    return cached.value
  }

  try {
    const result = await fetchNominatim(cleanQuery)
    setCache(normalizedQuery, result)
    return result
  } catch {
    setCache(normalizedQuery, null)
    return null
  }
}

module.exports = {
  resolveLocalMadridPlace,
  resolveMadridSearchLocation,
  normalizeMadridSearchText: normalize,
}
