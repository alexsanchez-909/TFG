import {
  Map as MapIcon,
  MapPin,
  MessageCircle,
  ParkingCircle,
  UserCog,
} from 'lucide-react'

const navItems = [
  { id: 'parking', label: 'Buscar parking', icon: MapIcon },
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'profile', label: 'Perfil', icon: UserCog },
]

function getTitle(activeSection) {
  if (activeSection === 'parking') {
    return 'Parking Madrid y vuelta al coche'
  }

  if (activeSection === 'chat') {
    return 'Chat Madrid por barrios'
  }

  return 'Perfil y ajustes'
}

export function AppHeader({
  activeSection,
  isLocating,
  locationAction,
  logo,
  onChangeSection,
  onSaveCurrentPosition,
}) {
  const saveButtonLabel = locationAction === 'saving' ? 'Guardando...' : 'He aparcado aqui'

  return (
    <header className="topbar">
      <div className="brand-block">
        <div className="brand-lockup">
          <img src={logo} alt="ParKing" />
          <div>
            <span className="eyebrow"><ParkingCircle size={18} /> ParKing</span>
            <h1>{getTitle(activeSection)}</h1>
          </div>
        </div>
      </div>

      <nav className="section-tabs" aria-label="Secciones">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            type="button"
            key={id}
            className={activeSection === id ? 'active' : ''}
            onClick={() => onChangeSection(id)}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>

      <div className="topbar-actions">
        <button
          type="button"
          className="primary-button"
          onClick={onSaveCurrentPosition}
          disabled={isLocating}
          title="Guardar automaticamente la posicion actual del coche"
        >
          <MapPin size={18} />
          {saveButtonLabel}
        </button>
      </div>
    </header>
  )
}
