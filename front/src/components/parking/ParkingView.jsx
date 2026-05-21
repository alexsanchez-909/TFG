import { ParkingFilters } from './ParkingFilters'
import { ParkingMap } from './ParkingMap'

export function ParkingView({ parking }) {
  return (
    <section className="section-view parking-view" aria-label="Busqueda de aparcamiento">
      <ParkingMap
        focusCenter={parking.focusCenter}
        hasUserPosition={parking.hasUserPosition}
        isLocating={parking.isLocating}
        locationAction={parking.locationAction}
        locationStatus={parking.locationStatus}
        onAcceptInitialLocation={parking.acceptInitialLocationPrompt}
        onLocateUser={parking.locateUser}
        parkings={parking.parkings}
        refreshRouteToSavedParking={parking.refreshRouteToSavedParking}
        routeInfo={parking.routeInfo}
        savedParking={parking.savedParking}
        saveSelectedParking={parking.saveSelectedParking}
        searchLocation={parking.searchLocation}
        selectedParking={parking.selectedParking}
        setSelectedParkingId={parking.setSelectedParkingId}
        isFavoriteParking={parking.isFavoriteParking}
        toggleFavoriteParking={parking.toggleFavoriteParking}
        userPosition={parking.userPosition}
        userPositionAccuracy={parking.userPositionAccuracy}
        onClearSavedParking={parking.clearSavedParking}
        onDismissInitialLocation={parking.dismissInitialLocationPrompt}
        shouldPromptLocation={parking.shouldPromptLocation}
      />

      <ParkingFilters
        effectiveParkingPage={parking.effectiveParkingPage}
        filters={parking.filters}
        isParkingLoading={parking.isParkingLoading}
        isFavoriteParking={parking.isFavoriteParking}
        paginatedParkings={parking.paginatedParkings}
        parkingSource={parking.parkingSource}
        parkings={parking.parkings}
        searchLocation={parking.searchLocation}
        searchStatus={parking.searchStatus}
        selectedParking={parking.selectedParking}
        setParkingPage={parking.setParkingPage}
        setSelectedParkingId={parking.setSelectedParkingId}
        totalParkingPages={parking.totalParkingPages}
        toggleFavoriteParking={parking.toggleFavoriteParking}
        updateFilter={parking.updateFilter}
      />
    </section>
  )
}
