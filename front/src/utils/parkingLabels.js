export function getParkingTypeLabel(type) {
  if (type === 'free') {
    return 'Gratis'
  }

  if (type === 'paid') {
    return 'Pago'
  }

  return 'Sin dato'
}

export function getParkingPriceLabel(parking) {
  if (parking.priceLabel) {
    return parking.priceLabel
  }

  if (parking.pricePerHour === null || parking.pricePerHour === undefined) {
    if (parking.type === 'free') {
      return 'Gratis'
    }

    if (parking.type === 'paid') {
      return 'Pago, tarifa sin dato'
    }

    return 'Precio sin dato'
  }

  if (parking.pricePerHour === 0) {
    return 'Gratis'
  }

  return `${parking.pricePerHour.toFixed(2)} EUR/h`
}

export function getParkingCapacityLabel(parking) {
  const capacity = parking.capacity ?? parking.totalPlaces
  if (parking.freePlaces !== null && parking.freePlaces !== undefined) {
    return capacity
      ? `${parking.freePlaces} libres de ${capacity}`
      : `${parking.freePlaces} libres`
  }

  if (capacity !== null && capacity !== undefined) {
    return `${capacity} plazas totales`
  }

  return 'Plazas sin dato'
}

export function getDistanceLabel(parking, formatDistance) {
  if (!Number.isFinite(parking.distanceKm)) {
    return null
  }

  return formatDistance(parking.distanceKm)
}
