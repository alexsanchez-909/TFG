const DEFAULT_REST_URL = 'https://servayto.madrid.es/MTPAR_RSINFO/restInfoParking'
const DEFAULT_PARK_AND_RIDE_URL =
  'https://datos.madrid.es/dataset/300531-0-aparcamientos-publicos/resource/300531-2-aparcamientos-publicos-json/download/300531-2-aparcamientos-publicos-json.json'
const ROTATIONAL_DATASET_URL =
  'https://datos.madrid.es/dataset/50027-0-aparcamientosocupacionyservicios'
const PARK_AND_RIDE_DATASET_URL =
  'https://datos.madrid.es/dataset/300531-0-aparcamientos-publicos'
const DEFAULT_RADIUS = 10000
const MAX_RADIUS = 30000
const MADRID_CENTER = { lat: 40.41678, lng: -3.70379 }
const LIST_CACHE_MS = 45 * 1000
const DETAIL_CACHE_MS = 8 * 60 * 1000
const PARK_AND_RIDE_CACHE_MS = 24 * 60 * 60 * 1000

const listCache = { expiresAt: 0, value: null, promise: null }
const parkAndRideCache = { expiresAt: 0, value: null, promise: null }
const detailCache = new Map()

const ZIP_DISTRICTS = {
  28001: 'Salamanca',
  28002: 'Chamartin',
  28004: 'Centro',
  28005: 'Centro',
  28006: 'Salamanca',
  28007: 'Retiro',
  28008: 'Moncloa-Aravaca',
  28010: 'Chamberi',
  28011: 'Latina',
  28012: 'Centro',
  28013: 'Centro',
  28014: 'Centro',
  28015: 'Centro',
  28020: 'Tetuan',
  28022: 'San Blas-Canillejas',
  28023: 'Moncloa-Aravaca',
  28024: 'Latina',
  28030: 'Moratalaz',
  28036: 'Chamartin',
  28049: 'Fuencarral-El Pardo',
  28050: 'Hortaleza',
  28054: 'Carabanchel',
}

function toNumber(value, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback
  }

  const number = Number(String(value ?? '').replace(',', '.'))
  return Number.isFinite(number) ? number : fallback
}

function parseTextNumber(value, fallback = null) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const match = String(value ?? '').replace(',', '.').match(/-?\d+(\.\d+)?/)
  return match ? Number(match[0]) : fallback
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function toRadians(value) {
  return (value * Math.PI) / 180
}

function distanceInKm(from, to) {
  const radius = 6371
  const dLat = toRadians(to.lat - from.lat)
  const dLng = toRadians(to.lng - from.lng)
  const lat1 = toRadians(from.lat)
  const lat2 = toRadians(to.lat)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2)

  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function cleanText(value) {
  return String(value ?? '')
    .replace(/&amp;ndash;/g, '-')
    .replace(/&ndash;/g, '-')
    .replace(/&nbsp;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getLocalIsoDate() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 19)
}

async function fetchJson(url, timeoutMs = 12000) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ParKing-TFG/1.0',
      },
    })

    const text = await response.text()
    if (!response.ok) {
      throw new Error(`Madrid parking API responded with ${response.status}`)
    }

    return JSON.parse(text.replace(/^\uFEFF/, ''))
  } finally {
    clearTimeout(timeout)
  }
}

async function cachedValue(cache, ttlMs, loader) {
  const now = Date.now()
  if (cache.value && cache.expiresAt > now) {
    return cache.value
  }

  if (!cache.promise) {
    cache.promise = loader()
      .then((value) => {
        cache.value = value
        cache.expiresAt = Date.now() + ttlMs
        return value
      })
      .finally(() => {
        cache.promise = null
      })
  }

  return cache.promise
}

function getRestBaseUrl() {
  return (process.env.MADRID_PARKING_REST_URL || DEFAULT_REST_URL).replace(/\/$/, '')
}

function getParkAndRideUrl() {
  return process.env.MADRID_PARK_AND_RIDE_URL || DEFAULT_PARK_AND_RIDE_URL
}

async function fetchRotationalList() {
  return cachedValue(listCache, LIST_CACHE_MS, async () => {
    const url = `${getRestBaseUrl()}/listParking?language=ES`
    const result = await fetchJson(url)
    return Array.isArray(result) ? result : []
  })
}

async function fetchParkAndRideList() {
  return cachedValue(parkAndRideCache, PARK_AND_RIDE_CACHE_MS, async () => {
    const result = await fetchJson(getParkAndRideUrl())
    return Array.isArray(result?.['@graph']) ? result['@graph'] : []
  })
}

async function fetchParkingDetail(id) {
  const cacheKey = String(id)
  const cached = detailCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value
  }

  const promise = (async () => {
    const params = new URLSearchParams({
      id: cacheKey,
      family: '001',
      date: getLocalIsoDate(),
      language: 'ES',
    })
    const detail = await fetchJson(`${getRestBaseUrl()}/detailParking?${params.toString()}`)
    detailCache.set(cacheKey, {
      value: detail,
      expiresAt: Date.now() + DETAIL_CACHE_MS,
    })
    return detail
  })().catch((error) => {
    detailCache.delete(cacheKey)
    throw error
  })

  detailCache.set(cacheKey, {
    value: promise,
    expiresAt: Date.now() + DETAIL_CACHE_MS,
  })

  return promise
}

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length)
  let index = 0

  async function worker() {
    while (index < items.length) {
      const currentIndex = index
      index += 1
      results[currentIndex] = await mapper(items[currentIndex], currentIndex)
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

function getTotalOccupation(occupations = []) {
  if (!Array.isArray(occupations)) {
    return null
  }

  const total = occupations.find((item) => cleanText(item.name).toLowerCase() === 'total')
  return total || occupations[0] || null
}

function getTotalPlaces(features = []) {
  if (!Array.isArray(features)) {
    return null
  }

  const total = features.find((feature) => cleanText(feature.name).toLowerCase() === 'total')
  return total ? parseTextNumber(total.content) : null
}

function hasFeature(features = [], needles = []) {
  const text = features
    .map((feature) => `${feature.name || ''} ${feature.content || ''} ${feature.nameField || ''}`)
    .join(' ')
    .toLowerCase()

  return needles.some((needle) => text.includes(needle))
}

function estimateFirstHourRate(rates = []) {
  if (!Array.isArray(rates) || rates.length === 0) {
    return null
  }

  const minuteRates = rates
    .filter((rate) => cleanText(rate.periodPricing).toLowerCase().includes('minuto'))
    .map((rate) => ({
      start: Math.max(0, parseTextNumber(rate.minutesStayInitation, 0)),
      end: parseTextNumber(rate.minutesStayEnd, 0),
      rate: parseTextNumber(rate.rate, null),
    }))
    .filter((rate) => rate.rate !== null && rate.end > rate.start)
    .sort((a, b) => a.start - b.start)

  let total = 0
  for (const item of minuteRates) {
    const segmentStart = item.start <= 0 ? 0 : item.start - 1
    const segmentEnd = Math.min(60, item.end)
    const minutes = Math.max(0, segmentEnd - segmentStart)
    const rangeMinutes = Math.max(1, item.end - item.start + 1)
    const minuteRate = item.rate > 3 ? item.rate / rangeMinutes : item.rate
    total += minutes * minuteRate
  }

  return total > 0 ? Math.round(total * 100) / 100 : null
}

function getRateLabel(pricePerHour, rates = []) {
  if (Number.isFinite(pricePerHour)) {
    return `${pricePerHour.toFixed(2)} EUR primera hora`
  }

  const dailyMax = rates.find((rate) => cleanText(rate.periodPricing).toLowerCase().includes('max'))
  const dailyMaxValue = parseTextNumber(dailyMax?.rate, null)
  if (dailyMaxValue !== null) {
    return `Maximo ${dailyMaxValue.toFixed(2)} EUR`
  }

  return 'Tarifa oficial sin detalle'
}

function getDistrictFromPostalCode(areaCode) {
  const postalCode = cleanText(areaCode).match(/\d{5}/)?.[0]
  return postalCode ? ZIP_DISTRICTS[postalCode] || '' : ''
}

function getKosLabel(value) {
  const id = value?.['@id'] || ''
  const tail = id.split('/').filter(Boolean).at(-1) || ''
  return tail
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/-/g, ' ')
    .trim()
}

function parseCapacity(description) {
  const text = cleanText(description).toLowerCase()
  const carMatch = text.match(/autom[oó]viles:\s*(\d+)/)
  const placesMatch = text.match(/(?:n[uú]mero de plazas|plazas):\s*(\d+)/)
  const looseMatch = text.match(/(\d+)\s+plazas/)
  return Number(carMatch?.[1] || placesMatch?.[1] || looseMatch?.[1]) || null
}

function getSearchHaystack(parking) {
  return [
    parking.name,
    parking.address,
    parking.district,
    parking.neighborhood,
    parking.province,
    parking.mode,
  ]
    .join(' ')
    .toLowerCase()
}

function normalizeRotationalParking(listItem, detail, origin) {
  const general = detail?.general || {}
  const features = Array.isArray(detail?.lstFeatures) ? detail.lstFeatures : []
  const rates = Array.isArray(detail?.lstRates) ? detail.lstRates : []
  const occupations = Array.isArray(detail?.lstOccupation)
    ? detail.lstOccupation
    : listItem.occupations || []
  const lat = toNumber(general.latitude || listItem.latitude, null)
  const lng = toNumber(general.longitude || listItem.longitude, null)

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null
  }

  const totalOccupation = getTotalOccupation(occupations)
  const freePlaces = parseTextNumber(totalOccupation?.free, null)
  const totalPlaces = getTotalPlaces(features)
  const pricePerHour = estimateFirstHourRate(rates)
  const distanceKm = distanceInKm(origin, { lat, lng })
  const areaCode = general.areaCode || listItem.areaCode
  const district = getDistrictFromPostalCode(areaCode)
  const schedule = cleanText(detail?.schedule)
  const open24h = /24\s*horas|24h|00:00.*23:59/i.test(schedule)
  const electric = hasFeature(features, ['electrica', 'eléctrica', 'recarga'])

  return {
    id: `madrid-rot-${listItem.id}`,
    madridId: listItem.id,
    name: cleanText(detail?.name || listItem.name || listItem.nickName || 'Aparcamiento Madrid'),
    type: 'paid',
    mode: 'rotational',
    community: 'Comunidad de Madrid',
    province: 'Madrid',
    district,
    neighborhood: '',
    address: cleanText(general.address || listItem.address || 'Madrid'),
    lat,
    lng,
    pricePerHour,
    priceLabel: getRateLabel(pricePerHour, rates),
    freePlaces,
    totalPlaces,
    capacity: totalPlaces,
    covered: true,
    electric,
    security: true,
    open24h,
    reliability: freePlaces !== null ? 98 : detail ? 93 : 86,
    distanceKm,
    access: 'publico',
    operator: 'Ayuntamiento de Madrid',
    openingHours: schedule || 'Horario oficial no publicado',
    occupationMoment: totalOccupation?.moment || null,
    rateSummary: rates
      .slice(0, 4)
      .map((rate) => `${cleanText(rate.description)} ${parseTextNumber(rate.rate, 0)} EUR`)
      .join(' · '),
    source: 'Ayuntamiento de Madrid',
    sourceUrl: ROTATIONAL_DATASET_URL,
    sourceDetail: 'Aparcamientos rotacionales con ocupacion en tiempo real, tarifas y servicios oficiales.',
  }
}

function normalizeListCandidate(item, origin) {
  const lat = toNumber(item.latitude, null)
  const lng = toNumber(item.longitude, null)

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null
  }

  return {
    ...item,
    lat,
    lng,
    distanceKm: distanceInKm(origin, { lat, lng }),
    district: getDistrictFromPostalCode(item.areaCode),
  }
}

function normalizeParkAndRide(item, origin) {
  const lat = toNumber(item.location?.latitude, null)
  const lng = toNumber(item.location?.longitude, null)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null
  }

  const organization = item.organization || {}
  const address = item.address || {}
  const description = cleanText(organization['organization-desc'])
  const totalPlaces = parseCapacity(description)
  const schedule = cleanText(organization.schedule)
  const district = getKosLabel(address.district)
  const neighborhood = getKosLabel(address.area)

  return {
    id: `madrid-dis-${item.id}`,
    madridId: item.id,
    name: cleanText(item.title || organization['organization-name'] || 'Aparcamiento disuasorio'),
    type: 'free',
    mode: 'park_and_ride',
    community: 'Comunidad de Madrid',
    province: 'Madrid',
    district,
    neighborhood,
    address: cleanText(address['street-address'] || 'Madrid'),
    lat,
    lng,
    pricePerHour: 0,
    priceLabel: 'Disuasorio municipal',
    freePlaces: null,
    totalPlaces,
    capacity: totalPlaces,
    covered: false,
    electric: /electrico|electrica|eléctrico|eléctrica/i.test(description),
    security: false,
    open24h: /24\s*horas|24h/i.test(schedule),
    reliability: totalPlaces ? 88 : 82,
    distanceKm: distanceInKm(origin, { lat, lng }),
    access: 'publico',
    operator: 'Ayuntamiento de Madrid',
    openingHours: schedule || 'Horario oficial no publicado',
    occupationMoment: null,
    rateSummary: 'Sin ocupacion en tiempo real en este recurso',
    source: 'Ayuntamiento de Madrid - Disuasorios',
    sourceUrl: item.relation || PARK_AND_RIDE_DATASET_URL,
    sourceDetail: 'Aparcamientos municipales disuasorios publicados por datos abiertos Madrid.',
  }
}

function isInsideRadius(parking, radius) {
  return Number.isFinite(parking.distanceKm) && parking.distanceKm * 1000 <= radius
}

async function fetchMadridParkings(query = {}) {
  const origin = {
    lat: toNumber(query.lat, MADRID_CENTER.lat),
    lng: toNumber(query.lng, MADRID_CENTER.lng),
  }
  const hasSearch = cleanText(query.search).length > 0
  const radius = hasSearch
    ? MAX_RADIUS
    : clamp(toNumber(query.radius, DEFAULT_RADIUS), DEFAULT_RADIUS, MAX_RADIUS)
  const detailLimit = clamp(toNumber(process.env.MADRID_DETAIL_LIMIT, 40), 0, 80)
  const search = cleanText(query.search).toLowerCase()

  const [rotationalList, parkAndRideList] = await Promise.all([
    fetchRotationalList(),
    fetchParkAndRideList().catch(() => []),
  ])

  const rotationalCandidates = rotationalList
    .map((item) => normalizeListCandidate(item, origin))
    .filter(Boolean)
    .filter((item) => isInsideRadius(item, radius))
    .filter((item) => {
      if (!search) {
        return true
      }

      return getSearchHaystack({
        name: item.name,
        address: item.address,
        district: item.district,
        province: 'Madrid',
        mode: 'rotational',
      }).includes(search)
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)

  const detailCandidates = rotationalCandidates.slice(0, detailLimit)
  const details = await mapWithConcurrency(detailCandidates, 6, async (item) => {
    try {
      return await fetchParkingDetail(item.id)
    } catch {
      return null
    }
  })
  const detailsById = new Map(detailCandidates.map((item, index) => [item.id, details[index]]))

  const rotationalParkings = rotationalCandidates
    .map((item) => normalizeRotationalParking(item, detailsById.get(item.id), origin))
    .filter(Boolean)

  const parkAndRideParkings = parkAndRideList
    .map((item) => normalizeParkAndRide(item, origin))
    .filter(Boolean)
    .filter((item) => isInsideRadius(item, radius))

  return [...rotationalParkings, ...parkAndRideParkings].sort((a, b) => {
    if (Number.isFinite(a.distanceKm) && Number.isFinite(b.distanceKm)) {
      return a.distanceKm - b.distanceKm
    }

    return b.reliability - a.reliability
  })
}

module.exports = { fetchMadridParkings, distanceInKm }
