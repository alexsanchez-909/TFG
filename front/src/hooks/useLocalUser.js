import { useEffect, useState } from 'react'
import { API_URL, defaultUserCar } from '../constants/app'
import {
  getAuthToken,
  getClientId,
  getUserCar,
  getUserSettings,
  setAuthToken as storeAuthToken,
} from '../utils/storage'

function normalizeUserCar(car = {}) {
  const incoming = car && typeof car === 'object' ? car : {}

  return {
    ...defaultUserCar,
    brand: String(incoming.brand || '').slice(0, 40),
    model: String(incoming.model || '').slice(0, 60),
    licensePlate: String(incoming.licensePlate || '').toUpperCase().slice(0, 16),
  }
}

function areUserCarsEqual(left, right) {
  return (
    left.brand === right.brand &&
    left.model === right.model &&
    left.licensePlate === right.licensePlate
  )
}

export function useLocalUser() {
  const [clientId] = useState(getClientId)
  const [authToken, setAuthToken] = useState(getAuthToken)
  const [authUser, setAuthUser] = useState(null)
  const [userSettings, setUserSettings] = useState(getUserSettings)
  const [userCar, setUserCar] = useState(getUserCar)
  const [hasLoadedProfile, setHasLoadedProfile] = useState(() => !getAuthToken())
  const [isAuthLoading, setIsAuthLoading] = useState(() => Boolean(getAuthToken()))
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    localStorage.setItem('parking-user-settings', JSON.stringify(userSettings))
  }, [userSettings])

  useEffect(() => {
    localStorage.setItem('parking-user-car', JSON.stringify(userCar))
  }, [userCar])

  useEffect(() => {
    if (!authToken) {
      return undefined
    }

    const controller = new AbortController()

    fetch(`${API_URL}/api/auth/me`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.profile) {
          setAuthUser(data.profile)
          setUserSettings((current) => ({
            ...current,
            ...data.profile.userSettings,
          }))
          setUserCar(normalizeUserCar(data.profile.car))
          setAuthError('')
        } else {
          storeAuthToken('')
          setAuthToken('')
        }
      })
      .catch(() => {
        storeAuthToken('')
        setAuthToken('')
        setAuthUser(null)
      })
      .finally(() => {
        setHasLoadedProfile(true)
        setIsAuthLoading(false)
      })

    return () => controller.abort()
  }, [authToken])

  useEffect(() => {
    if (!authToken || !hasLoadedProfile) {
      return undefined
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetch(`${API_URL}/api/users/me`, {
        method: 'PUT',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ car: userCar, userSettings }),
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.profile) {
            setAuthUser(data.profile)
            setUserCar((current) => {
              const next = normalizeUserCar(data.profile.car)
              return areUserCarsEqual(current, next) ? current : next
            })
          }
        })
        .catch(() => undefined)
    }, 350)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [authToken, hasLoadedProfile, userCar, userSettings])

  function updateUserSetting(key, value) {
    setUserSettings((current) => ({ ...current, [key]: value }))
  }

  function updateUserCar(key, value) {
    setUserCar((current) => normalizeUserCar({ ...current, [key]: value }))
  }

  async function saveUserCar(car) {
    const nextCar = normalizeUserCar(car)
    setUserCar((current) => (areUserCarsEqual(current, nextCar) ? current : nextCar))

    if (!authToken || !hasLoadedProfile) {
      return nextCar
    }

    const response = await fetch(`${API_URL}/api/users/me`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ car: nextCar, userSettings }),
    })
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'No se pudo guardar el coche')
    }

    if (data.profile) {
      setAuthUser(data.profile)
      setUserCar((current) => {
        const savedCar = normalizeUserCar(data.profile.car)
        return areUserCarsEqual(current, savedCar) ? current : savedCar
      })
    }

    return normalizeUserCar(data.profile?.car || nextCar)
  }

  async function authenticate(mode, credentials) {
    setIsAuthLoading(true)
    setAuthError('')

    try {
      const response = await fetch(`${API_URL}/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...credentials,
          clientId,
          car: userCar,
          userSettings,
        }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo autenticar')
      }

      storeAuthToken(data.token)
      setAuthToken(data.token)
      setAuthUser(data.profile)
      setUserSettings((current) => ({
        ...current,
        ...data.profile.userSettings,
      }))
      setUserCar(normalizeUserCar(data.profile.car))
      setHasLoadedProfile(true)
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setIsAuthLoading(false)
    }
  }

  function logout() {
    storeAuthToken('')
    setAuthToken('')
    setAuthUser(null)
    setAuthError('')
    setHasLoadedProfile(true)
  }

  return {
    clientId,
    authToken,
    authUser,
    authError,
    conductorId: authUser?.username || '',
    hasLoadedProfile,
    isAdmin: authUser?.role === 'admin',
    isAuthenticated: Boolean(authToken && authUser),
    isAuthLoading,
    login: (credentials) => authenticate('login', credentials),
    logout,
    register: (credentials) => authenticate('register', credentials),
    saveUserCar,
    userCar,
    userSettings,
    updateUserCar,
    updateUserSetting,
  }
}
