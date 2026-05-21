export const API_URL = import.meta.env.VITE_API_URL || ''
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL
export const DEFAULT_POSITION = [40.41678, -3.70379]
export const PARKINGS_PER_PAGE = 7

export const defaultUserSettings = {
  notifyMessages: true,
  shareLocation: false,
  autoSavePlace: false,
  aiModerationHints: true,
  routeMode: 'walking',
  maxWalkingMinutes: 12,
}

export const defaultUserCar = {
  brand: '',
  model: '',
  licensePlate: '',
}
