import { useEffect, useMemo, useState } from 'react'
import { API_URL, DEFAULT_POSITION, PARKINGS_PER_PAGE } from '../constants/app'
import { distanceInKm, formatDistance } from '../utils/geo'
import {
  setFavoriteParkingIds as storeFavoriteParkingIds,
  setSavedParking as storeSavedParking,
} from '../utils/storage'

const LOCATION_PROMPT_KEY = 'parking-location-prompt'
const LOCATION_TIMEOUT_MS = 15000
const HIGH_ACCURACY_TARGET_METERS = 80
const EMPTY_FAVORITE_PARKING_IDS = []

function formatAccuracy(meters) {
  if (!Number.isFinite(meters)) {
    return ''
  }

  if (meters < 1000) {
    return `${Math.round(meters)} m`
  }

  return `${(meters / 1000).toFixed(1)} km`
}

function getLocationStatus(accuracy) {
  const accuracyLabel = formatAccuracy(accuracy)

  if (!accuracyLabel) {
    return 'Posicion actualizada'
  }

  if (accuracy <= 150) {
    return `Posicion precisa (±${accuracyLabel})`
  }

  if (accuracy <= 1000) {
    return `Posicion aproximada (±${accuracyLabel})`
  }

  return `Posicion muy aproximada (±${accuracyLabel})`
}

function getLocationErrorMessage(error) {
  if (error?.code === 1) {
    return 'Permiso de ubicacion denegado'
  }

  if (error?.code === 2) {
    return 'No se pudo calcular tu ubicacion'
  }

  if (error?.code === 3) {
    return 'La ubicacion ha tardado demasiado'
  }

  return 'No se pudo actualizar la ubicacion'
}

export function useParking(userSettings, authToken, authUserId = '') {
  const [filters, setFilters] = useState({
    search: '',
    type: 'all',
    covered: false,
    electric: false,
    security: false,
    open24h: false,
  })
  const [parkings, setParkings] = useState([])
  const [isParkingLoading, setIsParkingLoading] = useState(true)
  const [parkingSource, setParkingSource] = useState({
    source: 'Ayuntamiento de Madrid',
    sourceWarning: null,
  })
  const [parkingPage, setParkingPage] = useState(1)
  const [selectedParkingId, setSelectedParkingId] = useState('')
  const [favoriteParkingIds, setFavoriteParkingIds] = useState([])
  const [loadedParkingProfileKey, setLoadedParkingProfileKey] = useState('')
  const [userPosition, setUserPosition] = useState(DEFAULT_POSITION)
  const [hasUserPosition, setHasUserPosition] = useState(false)
  const [userPositionAccuracy, setUserPositionAccuracy] = useState(null)
  const [hasAnsweredLocationPrompt, setHasAnsweredLocationPrompt] = useState(
    () => Boolean(localStorage.getItem(LOCATION_PROMPT_KEY)),
  )
  const [locationStatus, setLocationStatus] = useState('Madrid como punto inicial')
  const [locationAction, setLocationAction] = useState(null)
  const [searchLocation, setSearchLocation] = useState(null)
  const [searchStatus, setSearchStatus] = useState('')
  const [savedParking, setSavedParking] = useState(null)
  const [routePlan, setRoutePlan] = useState(null)

  const parkingProfileKey = authToken ? `auth:${authUserId || authToken}` : ''
  const hasLoadedParkingProfile =
    Boolean(parkingProfileKey) && loadedParkingProfileKey === parkingProfileKey
  const activeFavoriteParkingIds = hasLoadedParkingProfile
    ? favoriteParkingIds
    : EMPTY_FAVORITE_PARKING_IDS
  const activeSavedParking = hasLoadedParkingProfile ? savedParking : null
  const favoriteParkingIdSet = useMemo(
    () => new Set(activeFavoriteParkingIds),
    [activeFavoriteParkingIds],
  )

  const filteredParkings = useMemo(() => {
    if (filters.type !== 'favorites') {
      return parkings
    }

    return parkings.filter((parking) => favoriteParkingIdSet.has(parking.id))
  }, [favoriteParkingIdSet, filters.type, parkings])

  const selectedParking = useMemo(
    () => filteredParkings.find((parking) => parking.id === selectedParkingId) || null,
    [filteredParkings, selectedParkingId],
  )

  const totalParkingPages = Math.max(1, Math.ceil(filteredParkings.length / PARKINGS_PER_PAGE))
  const effectiveParkingPage = Math.min(parkingPage, totalParkingPages)
  const paginatedParkings = useMemo(() => {
    const start = (effectiveParkingPage - 1) * PARKINGS_PER_PAGE
    return filteredParkings.slice(start, start + PARKINGS_PER_PAGE)
  }, [effectiveParkingPage, filteredParkings])

  const parkingQuery = useMemo(() => {
    const query = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      query.set(key, String(key === 'type' && value === 'favorites' ? 'all' : value))
    })
    query.set('lat', String(userPosition[0]))
    query.set('lng', String(userPosition[1]))
    query.set('radius', String(Math.max(10000, Math.min(30000, userSettings.maxWalkingMinutes * 900))))
    return query.toString()
  }, [filters, userPosition, userSettings.maxWalkingMinutes])

  const fallbackRouteInfo = useMemo(() => {
    if (!activeSavedParking || !hasUserPosition) {
      return null
    }

    const destination = [activeSavedParking.lat, activeSavedParking.lng]
    const km = distanceInKm(userPosition, destination)
    return {
      positions: [userPosition, destination],
      distance: formatDistance(km),
      minutes: Math.max(2, Math.ceil((km / 4.8) * 60)),
      mode: 'estimada',
    }
  }, [activeSavedParking, hasUserPosition, userPosition])

  const routeKey = activeSavedParking && hasUserPosition
    ? `${userPosition[0]},${userPosition[1]}:${activeSavedParking.id}:${activeSavedParking.lat},${activeSavedParking.lng}`
    : ''
  const routeInfo = routePlan?.key === routeKey ? routePlan : fallbackRouteInfo

  const focusCenter = useMemo(() => {
    if (selectedParking) {
      return [selectedParking.lat, selectedParking.lng]
    }

    if (searchLocation) {
      return [searchLocation.lat, searchLocation.lng]
    }

    if (activeSavedParking) {
      return [activeSavedParking.lat, activeSavedParking.lng]
    }

    return userPosition
  }, [activeSavedParking, searchLocation, selectedParking, userPosition])

  useEffect(() => {
    const controller = new AbortController()

    fetch(`${API_URL}/api/parkings?${parkingQuery}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        setParkingSource({
          source: data.source || 'Ayuntamiento de Madrid',
          sourceWarning: data.sourceWarning || null,
        })
        setSearchLocation(data.searchLocation || null)
        setSearchStatus(
          filters.search.trim()
            ? data.searchLocation
              ? `${data.searchLocation.type} encontrado: ${data.searchLocation.label}`
              : 'Buscando por nombre, direccion o datos del parking'
            : '',
        )
        setParkings(data.results || [])
        setIsParkingLoading(false)
      })
      .catch((error) => {
        if (error.name === 'AbortError') {
          return
        }

        setParkingSource({
          source: 'Sin conexion',
          sourceWarning: 'No se pudo cargar la busqueda de parkings.',
        })
        setSearchLocation(null)
        setSearchStatus(filters.search.trim() ? 'No se pudo resolver esa zona' : '')
        setParkings([])
        setIsParkingLoading(false)
      })

    return () => controller.abort()
  }, [filters.search, parkingQuery])

  useEffect(() => {
    if (!parkingProfileKey || loadedParkingProfileKey !== parkingProfileKey) {
      return
    }

    storeSavedParking(savedParking, parkingProfileKey)
  }, [loadedParkingProfileKey, parkingProfileKey, savedParking])

  useEffect(() => {
    if (!parkingProfileKey || loadedParkingProfileKey !== parkingProfileKey) {
      return
    }

    storeFavoriteParkingIds(favoriteParkingIds, parkingProfileKey)
  }, [favoriteParkingIds, loadedParkingProfileKey, parkingProfileKey])

  useEffect(() => {
    if (!authToken) {
      return undefined
    }

    const controller = new AbortController()

    fetch(`${API_URL}/api/users/me`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('No se pudo cargar el perfil de parking')
        }

        return response.json()
      })
      .then((data) => {
        if (data.profile) {
          setFavoriteParkingIds(data.profile.favoriteParkingIds || [])
          setSavedParking(data.profile.savedParking || null)
          setLoadedParkingProfileKey(parkingProfileKey)
        }
      })
      .catch(() => undefined)

    return () => controller.abort()
  }, [authToken, parkingProfileKey])

  useEffect(() => {
    if (!authToken || loadedParkingProfileKey !== parkingProfileKey) {
      return undefined
    }

    const controller = new AbortController()
    const headers = {
      Authorization: `Bearer ${authToken}`,
      'Content-Type': 'application/json',
    }
    const timer = window.setTimeout(() => {
      fetch(`${API_URL}/api/users/me/parking`, {
        method: 'PATCH',
        signal: controller.signal,
        headers,
        body: JSON.stringify({ favoriteParkingIds, savedParking }),
      }).catch(() => undefined)
    }, 350)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [
    authToken,
    favoriteParkingIds,
    loadedParkingProfileKey,
    parkingProfileKey,
    savedParking,
  ])

  useEffect(() => {
    if (!activeSavedParking || !hasUserPosition) {
      return undefined
    }

    const controller = new AbortController()
    const [fromLat, fromLng] = userPosition
    const url = `https://router.project-osrm.org/route/v1/walking/${fromLng},${fromLat};${activeSavedParking.lng},${activeSavedParking.lat}?overview=full&geometries=geojson`

    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error('No route')
        }

        return response.json()
      })
      .then((data) => {
        const route = data.routes?.[0]
        const coordinates = route?.geometry?.coordinates || []
        if (!coordinates.length) {
          throw new Error('Empty route')
        }

        setRoutePlan({
          key: routeKey,
          positions: coordinates.map(([lng, lat]) => [lat, lng]),
          distance: formatDistance(route.distance / 1000),
          minutes: Math.max(1, Math.ceil(route.duration / 60)),
          mode: 'calle a calle',
        })
      })
      .catch(() => undefined)

    return () => controller.abort()
  }, [activeSavedParking, hasUserPosition, routeKey, userPosition])

  function updateFilter(key, value) {
    const canFilterLocally =
      key === 'type' && (value === 'favorites' || (filters.type === 'favorites' && value === 'all'))

    setIsParkingLoading(!canFilterLocally)
    setParkingPage(1)
    if (key === 'search') {
      setSearchLocation(null)
      setSearchStatus(String(value).trim() ? 'Buscando zona o parking...' : '')
      setSelectedParkingId('')
    }
    setFilters((current) => ({ ...current, [key]: value }))
  }

  function requestCurrentPosition(status, action) {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocalizacion no disponible')
      return Promise.reject(new Error('Geolocalizacion no disponible'))
    }

    setLocationAction(action)
    setLocationStatus(status)

    return new Promise((resolve, reject) => {
      let bestCoords = null
      let settled = false
      let watchId = null

      function cleanup() {
        window.clearTimeout(timeoutId)
        if (watchId !== null) {
          navigator.geolocation.clearWatch(watchId)
        }
      }

      function applyPosition(coords) {
        const accuracy = Number.isFinite(coords.accuracy) ? coords.accuracy : null
        const position = [coords.latitude, coords.longitude]
        const isBetterReading =
          !bestCoords ||
          !Number.isFinite(bestCoords.accuracy) ||
          (Number.isFinite(accuracy) && accuracy <= bestCoords.accuracy)

        if (isBetterReading) {
          bestCoords = coords
          setIsParkingLoading(true)
          setHasUserPosition(true)
          setUserPositionAccuracy(accuracy)
          setUserPosition(position)
          setLocationStatus(getLocationStatus(accuracy))
        }

        return position
      }

      function finishWithPosition(coords) {
        if (settled) {
          return
        }

        settled = true
        cleanup()
        resolve(applyPosition(coords))
      }

      function finishWithError(error) {
        if (settled) {
          return
        }

        if (bestCoords) {
          finishWithPosition(bestCoords)
          return
        }

        settled = true
        cleanup()
        const message = getLocationErrorMessage(error)
        setLocationStatus(message)
        reject(new Error(message))
      }

      const timeoutId = window.setTimeout(() => {
        finishWithError({ code: 3 })
      }, LOCATION_TIMEOUT_MS)

      watchId = navigator.geolocation.watchPosition(
        ({ coords }) => {
          const position = applyPosition(coords)
          if (!Number.isFinite(coords.accuracy) || coords.accuracy <= HIGH_ACCURACY_TARGET_METERS) {
            finishWithPosition(coords)
            return
          }

          setLocationStatus(`${getLocationStatus(coords.accuracy)}. Mejorando precision...`)
          return position
        },
        finishWithError,
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: LOCATION_TIMEOUT_MS,
        },
      )
    }).finally(() => setLocationAction(null))
  }

  async function locateUser() {
    if (locationAction) {
      return null
    }

    try {
      return await requestCurrentPosition('Actualizando tu posicion...', 'locating')
    } catch {
      return null
    }
  }

  async function acceptInitialLocationPrompt() {
    const position = await locateUser()

    if (position) {
      setHasAnsweredLocationPrompt(true)
      localStorage.setItem(LOCATION_PROMPT_KEY, 'accepted')
    }
  }

  function dismissInitialLocationPrompt() {
    setHasAnsweredLocationPrompt(true)
    localStorage.setItem(LOCATION_PROMPT_KEY, 'dismissed')
  }

  async function saveCurrentPosition() {
    if (locationAction) {
      return
    }

    try {
      const position = await requestCurrentPosition('Guardando ubicacion del coche...', 'saving')
      setSelectedParkingId('')
      setSavedParking({
        id: 'current-position',
        name: 'Mi coche',
        address: 'Ubicacion guardada automaticamente',
        lat: position[0],
        lng: position[1],
        savedAt: new Date().toISOString(),
      })
      setLocationStatus('Coche guardado. Ruta lista para cuando vuelvas.')
    } catch {
      return
    }
  }

  async function refreshRouteToSavedParking() {
    if (locationAction) {
      return
    }

    if (!activeSavedParking) {
      setLocationStatus('Guarda primero donde has aparcado')
      return
    }

    try {
      setSelectedParkingId('')
      await requestCurrentPosition('Actualizando ruta al coche...', 'routing')
    } catch {
      return
    }
  }

  function saveSelectedParking() {
    if (!selectedParking) {
      return
    }

    setSavedParking({
      id: selectedParking.id,
      name: selectedParking.name,
      address: selectedParking.address,
      lat: selectedParking.lat,
      lng: selectedParking.lng,
      savedAt: new Date().toISOString(),
    })
  }

  function toggleFavoriteParking(parkingId) {
    setFavoriteParkingIds((current) =>
      current.includes(parkingId)
        ? current.filter((candidate) => candidate !== parkingId)
        : [...current, parkingId],
    )
  }

  return {
    filters,
    updateFilter,
    isParkingLoading,
    parkings: filteredParkings,
    allParkingsCount: parkings.length,
    parkingSource,
    paginatedParkings,
    selectedParking,
    setSelectedParkingId,
    effectiveParkingPage,
    totalParkingPages,
    setParkingPage,
    userPosition,
    userPositionAccuracy,
    hasUserPosition,
    locationStatus,
    shouldPromptLocation: !hasUserPosition && !hasAnsweredLocationPrompt,
    searchLocation,
    searchStatus,
    locationAction,
    isLocating: Boolean(locationAction),
    savedParking: activeSavedParking,
    favoriteParkingIds: activeFavoriteParkingIds,
    favoriteParkingsCount: activeFavoriteParkingIds.length,
    isFavoriteParking: (parkingId) => favoriteParkingIdSet.has(parkingId),
    routeInfo,
    focusCenter,
    locateUser,
    acceptInitialLocationPrompt,
    dismissInitialLocationPrompt,
    saveCurrentPosition,
    refreshRouteToSavedParking,
    saveSelectedParking,
    toggleFavoriteParking,
    clearSavedParking: () => setSavedParking(null),
  }
}
