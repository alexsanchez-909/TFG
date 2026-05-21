import { useEffect } from 'react'
import L from 'leaflet'
import {
  CircleMarker,
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet'
import { Check, Crosshair, LocateFixed, Navigation, Route, Star, X } from 'lucide-react'
import { DEFAULT_POSITION } from '../../constants/app'
import { getParkingCapacityLabel, getParkingPriceLabel } from '../../utils/parkingLabels'

function createParkingIcon(type, isSelected) {
  const markerText = type === 'free' ? 'G' : type === 'paid' ? 'P' : '?'

  return L.divIcon({
    className: `parking-marker ${type === 'free' ? 'free' : type === 'paid' ? 'paid' : 'unknown'} ${isSelected ? 'selected' : ''}`,
    html: `<span>${markerText}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  })
}

const savedParkingIcon = L.divIcon({
  className: 'saved-marker',
  html: '<span>C</span>',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
})

const searchOriginIcon = L.divIcon({
  className: 'search-origin-marker',
  html: '<span>B</span>',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
})

function MapFocus({ center, zoom }) {
  const map = useMap()

  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom, { duration: 0.7 })
    }
  }, [center, map, zoom])

  return null
}

export function ParkingMap({
  focusCenter,
  hasUserPosition,
  isLocating,
  locationAction,
  locationStatus,
  onAcceptInitialLocation,
  onLocateUser,
  parkings,
  refreshRouteToSavedParking,
  routeInfo,
  savedParking,
  saveSelectedParking,
  searchLocation,
  selectedParking,
  setSelectedParkingId,
  isFavoriteParking,
  toggleFavoriteParking,
  userPosition,
  userPositionAccuracy,
  onClearSavedParking,
  onDismissInitialLocation,
  shouldPromptLocation,
}) {
  const routeButtonLabel = locationAction === 'routing' ? 'Calculando...' : 'Ir al coche'
  const mapStatus = searchLocation ? `Buscando cerca de ${searchLocation.label}` : locationStatus
  const formattedAccuracy = Number.isFinite(userPositionAccuracy)
    ? userPositionAccuracy < 1000
      ? `${Math.round(userPositionAccuracy)} m`
      : `${(userPositionAccuracy / 1000).toFixed(1)} km`
    : ''

  return (
    <section className="map-panel" aria-label="Mapa de aparcamiento">
      <div className="map-status">
        <span><Crosshair size={16} /> {mapStatus}</span>
        {routeInfo && (
          <span><Route size={16} /> {routeInfo.distance} / {routeInfo.minutes} min / {routeInfo.mode}</span>
        )}
      </div>

      <MapContainer center={DEFAULT_POSITION} zoom={13} scrollWheelZoom className="map">
        <TileLayer
          attribution='&copy; OpenStreetMap &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        <MapFocus center={focusCenter} zoom={selectedParking ? 15 : 13} />
        {hasUserPosition && (
          <>
            {Number.isFinite(userPositionAccuracy) && userPositionAccuracy <= 3000 && (
              <Circle
                center={userPosition}
                radius={Math.max(35, userPositionAccuracy)}
                pathOptions={{ color: '#ff7a1a', fillColor: '#ff9b3d', fillOpacity: 0.12, weight: 2 }}
              />
            )}
            <CircleMarker
              center={userPosition}
              radius={9}
              pathOptions={{ color: '#ff7a1a', fillColor: '#ff9b3d', fillOpacity: 0.95 }}
            >
              <Popup>
                Tu posicion
                {formattedAccuracy ? ` / precision aproximada ${formattedAccuracy}` : ''}
              </Popup>
            </CircleMarker>
          </>
        )}
        {searchLocation && (
          <Marker position={[searchLocation.lat, searchLocation.lng]} icon={searchOriginIcon}>
            <Popup>
              <strong>{searchLocation.label}</strong>
              <br />
              {searchLocation.type} buscado
            </Popup>
          </Marker>
        )}
        {parkings.map((parking) => (
          <Marker
            key={parking.id}
            position={[parking.lat, parking.lng]}
            icon={createParkingIcon(parking.type, selectedParking?.id === parking.id)}
            eventHandlers={{ click: () => setSelectedParkingId(parking.id) }}
          >
            <Popup>
              <strong>{parking.name}</strong>
              <br />
              <span className="capacity-highlight">{getParkingCapacityLabel(parking)}</span>
              {' / '}
              {getParkingPriceLabel(parking)}
              <br />
              {parking.sourceUrl ? (
                <a href={parking.sourceUrl} target="_blank" rel="noreferrer">Ver ficha oficial</a>
              ) : (
                parking.source
              )}
              <br />
              <button
                type="button"
                className={`popup-favorite-button ${isFavoriteParking(parking.id) ? 'active' : ''}`}
                onClick={() => toggleFavoriteParking(parking.id)}
              >
                <Star size={15} fill={isFavoriteParking(parking.id) ? 'currentColor' : 'none'} />
                {isFavoriteParking(parking.id) ? 'Favorito' : 'Anadir favorito'}
              </button>
            </Popup>
          </Marker>
        ))}
        {savedParking && (
          <Marker position={[savedParking.lat, savedParking.lng]} icon={savedParkingIcon}>
            <Popup>{savedParking.name}</Popup>
          </Marker>
        )}
        {routeInfo && (
          <Polyline
            positions={routeInfo.positions}
            pathOptions={{ color: '#f59e0b', weight: 5, dashArray: '8 10' }}
          />
        )}
      </MapContainer>

      <button
        type="button"
        className="map-locate-control"
        onClick={onLocateUser}
        disabled={isLocating}
        title="Actualizar mi ubicacion"
      >
        <LocateFixed size={17} />
        {locationAction === 'locating' ? 'Ubicando...' : 'Mi ubicacion'}
      </button>

      {shouldPromptLocation && (
        <div className="location-consent-card">
          <div>
            <span className="eyebrow"><LocateFixed size={16} /> Ubicacion inicial</span>
            <strong>Centra el mapa donde estas ahora</strong>
            <small>Asi podemos mostrarte los parkings mas cercanos nada mas entrar.</small>
          </div>
          <div className="location-consent-actions">
            <button
              type="button"
              className="primary-button"
              onClick={onAcceptInitialLocation}
              disabled={isLocating}
            >
              <LocateFixed size={17} />
              {locationAction === 'locating' ? 'Ubicando...' : 'Usar mi ubicacion'}
            </button>
            <button type="button" className="secondary-button" onClick={onDismissInitialLocation}>
              Ahora no
            </button>
          </div>
        </div>
      )}

      <div className="route-dock">
        <div>
          <span className="eyebrow"><Navigation size={16} /> Plaza guardada</span>
          <strong>{savedParking?.name || 'Sin plaza guardada'}</strong>
          <small>{savedParking?.address || 'Marca tu posicion o guarda un parking de la lista'}</small>
        </div>
        <div className="dock-actions">
          {savedParking && (
            <button
              type="button"
              className="primary-button"
              onClick={refreshRouteToSavedParking}
              disabled={isLocating}
            >
              <Navigation size={17} />
              {routeButtonLabel}
            </button>
          )}
          <button type="button" className="secondary-button" onClick={saveSelectedParking} disabled={!selectedParking}>
            <Check size={17} />
            Guardar seleccionado
          </button>
          <button
            type="button"
            className="icon-button danger"
            onClick={onClearSavedParking}
            disabled={!savedParking}
            title="Borrar plaza"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}
