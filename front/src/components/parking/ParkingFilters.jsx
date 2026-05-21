import {
  CarFront,
  Clock,
  Filter,
  MapPin,
  Navigation,
  ParkingCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Zap,
} from 'lucide-react'
import { formatDistance } from '../../utils/geo'
import {
  getDistanceLabel,
  getParkingCapacityLabel,
  getParkingPriceLabel,
  getParkingTypeLabel,
} from '../../utils/parkingLabels'

export function ParkingFilters({
  effectiveParkingPage,
  filters,
  isParkingLoading,
  isFavoriteParking,
  paginatedParkings,
  parkingSource,
  parkings,
  searchLocation,
  searchStatus,
  selectedParking,
  setParkingPage,
  setSelectedParkingId,
  totalParkingPages,
  toggleFavoriteParking,
  updateFilter,
}) {
  return (
    <aside className="filters-panel" aria-label="Filtros de busqueda">
      <div className="panel-heading">
        <SlidersHorizontal size={20} />
        <h2>Filtros</h2>
      </div>

      <label className="field">
        <span><Search size={16} /> Calle, barrio o zona</span>
        <input
          value={filters.search}
          onChange={(event) => updateFilter('search', event.target.value)}
          placeholder="Sol, Calle Alcala, Malasana..."
        />
      </label>
      {filters.search.trim() && (
        <div className={`search-hint ${searchLocation ? 'resolved' : ''}`}>
          <MapPin size={15} />
          <span>
            {searchLocation
              ? `Cerca de ${searchLocation.label}`
              : searchStatus || 'Buscando zona o parking...'}
          </span>
        </div>
      )}

      <div className="segmented">
        {[
          ['all', 'Todos'],
          ['free', 'Gratis'],
          ['paid', 'Pago'],
          ['favorites', 'Favoritos'],
        ].map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={filters.type === value ? 'active' : ''}
            onClick={() => updateFilter('type', value)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="toggle-grid">
        {[
          ['covered', 'Cubierto', <ParkingCircle size={16} />],
          ['electric', 'Cargador', <Zap size={16} />],
          ['security', 'Vigilado', <ShieldCheck size={16} />],
          ['open24h', '24h', <Clock size={16} />],
        ].map(([key, label, icon]) => (
          <label key={key} className="toggle">
            <input
              type="checkbox"
              checked={filters[key]}
              onChange={(event) => updateFilter(key, event.target.checked)}
            />
            <span>{icon}{label}</span>
          </label>
        ))}
      </div>

      <div className="parking-list">
        <div className="list-title">
          <Filter size={17} />
          <span>{parkings.length} resultados</span>
        </div>
        <div className="source-banner">
          <strong>{parkingSource.source}</strong>
          <span>{parkingSource.sourceWarning || 'Datos oficiales de aparcamientos de Madrid.'}</span>
        </div>
        <div className="parking-page-list">
          {isParkingLoading && <p className="empty-state">Cargando datos oficiales de Madrid...</p>}
          {!isParkingLoading && paginatedParkings.length === 0 && (
            <p className="empty-state">
              {filters.type === 'favorites'
                ? 'Todavia no has marcado parkings favoritos.'
                : 'No hay parkings con estos filtros.'}
            </p>
          )}
          {!isParkingLoading && paginatedParkings.map((parking) => (
            <article
              key={parking.id}
              className={`parking-item ${selectedParking?.id === parking.id ? 'selected' : ''}`}
            >
              <button
                type="button"
                className={`favorite-button ${isFavoriteParking(parking.id) ? 'active' : ''}`}
                onClick={() => toggleFavoriteParking(parking.id)}
                aria-pressed={isFavoriteParking(parking.id)}
                title={isFavoriteParking(parking.id) ? 'Quitar de favoritos' : 'Anadir a favoritos'}
              >
                <Star size={17} fill={isFavoriteParking(parking.id) ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className="parking-select-button"
                onClick={() => setSelectedParkingId(parking.id)}
              >
                <span className={`type-pill ${parking.type}`}>
                  {getParkingTypeLabel(parking.type)}
                </span>
                <strong>{parking.name}</strong>
                <small>{parking.address}</small>
                <span className="parking-meta">
                  <span className="capacity-highlight">
                    <CarFront size={15} /> {getParkingCapacityLabel(parking)}
                  </span>
                  {getParkingPriceLabel(parking)}
                  {getDistanceLabel(parking, formatDistance) && (
                    <>
                      <Navigation size={15} /> {getDistanceLabel(parking, formatDistance)}
                    </>
                  )}
                </span>
                <span className="parking-source">Fuente: {parking.source}</span>
              </button>
            </article>
          ))}
        </div>
        <div className="pagination">
          <button
            type="button"
            onClick={() => setParkingPage((current) => Math.max(1, current - 1))}
            disabled={effectiveParkingPage === 1}
          >
            Anterior
          </button>
          <span>{effectiveParkingPage} / {totalParkingPages}</span>
          <button
            type="button"
            onClick={() => setParkingPage((current) => Math.min(totalParkingPages, current + 1))}
            disabled={effectiveParkingPage === totalParkingPages}
          >
            Siguiente
          </button>
        </div>
      </div>
    </aside>
  )
}
