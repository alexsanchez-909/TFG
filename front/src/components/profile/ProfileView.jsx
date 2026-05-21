import { useState } from 'react'
import {
  Bell,
  Car,
  Check,
  Crosshair,
  Hash,
  Lock,
  LogOut,
  Mail,
  Map as MapIcon,
  MapPin,
  Moon,
  Navigation,
  ParkingCircle,
  Pencil,
  Route,
  Settings,
  ShieldCheck,
  Sun,
  Tag,
  UserCog,
  Users,
  X,
} from 'lucide-react'

const emptyCar = {
  brand: '',
  model: '',
  licensePlate: '',
}

function getCarDraft(car = {}) {
  const source = car && typeof car === 'object' ? car : {}

  return {
    brand: String(source.brand || '').slice(0, 40),
    model: String(source.model || '').slice(0, 60),
    licensePlate: String(source.licensePlate || '').toUpperCase().slice(0, 16),
  }
}

export function ProfileView({
  authUser,
  onChangeSection,
  onClearSavedParking,
  onLogout,
  parkingCount,
  savedParking,
  saveUserCar,
  theme,
  onToggleTheme,
  updateUserCar,
  updateUserSetting,
  userCar = {},
  userSettings,
  messagesCount,
  moderationQueueCount,
}) {
  const isDarkTheme = theme === 'dark'
  const [isCarModalOpen, setIsCarModalOpen] = useState(false)
  const [carDraft, setCarDraft] = useState(() => getCarDraft(userCar))
  const [isCarSaving, setIsCarSaving] = useState(false)
  const [carSaveError, setCarSaveError] = useState('')
  const carName = [userCar.brand, userCar.model].filter(Boolean).join(' ')
  const carSummary = carName || 'Sin coche guardado'
  const carLicensePlate = userCar.licensePlate || 'Matricula pendiente'
  const profileStats = [
    { label: 'Parkings visibles', value: parkingCount },
    { label: 'Mensajes sala', value: messagesCount },
    { label: 'Pendientes moderacion', value: moderationQueueCount },
  ]

  function openCarModal() {
    setCarDraft(getCarDraft(userCar))
    setCarSaveError('')
    setIsCarModalOpen(true)
  }

  function closeCarModal() {
    setCarDraft(emptyCar)
    setCarSaveError('')
    setIsCarModalOpen(false)
  }

  function updateCarDraft(key, value) {
    setCarDraft((current) => ({
      ...current,
      [key]: key === 'licensePlate'
        ? String(value).toUpperCase().slice(0, 16)
        : String(value).slice(0, key === 'model' ? 60 : 40),
    }))
  }

  async function saveCarDraft(event) {
    event.preventDefault()
    setIsCarSaving(true)
    setCarSaveError('')

    try {
      const nextCar = {
        brand: carDraft.brand.trim(),
        model: carDraft.model.trim(),
        licensePlate: carDraft.licensePlate.trim(),
      }

      if (saveUserCar) {
        await saveUserCar(nextCar)
      } else {
        updateUserCar('brand', nextCar.brand)
        updateUserCar('model', nextCar.model)
        updateUserCar('licensePlate', nextCar.licensePlate)
      }

      setIsCarModalOpen(false)
    } catch (error) {
      setCarSaveError(error.message || 'No se pudo guardar el coche')
    } finally {
      setIsCarSaving(false)
    }
  }

  return (
    <section className="section-view profile-view" aria-label="Perfil de usuario">
      <section className="profile-panel identity-panel">
        <div className="profile-avatar">
          <UserCog size={34} />
        </div>
        <div>
          <span className="eyebrow"><UserCog size={16} /> Perfil local</span>
          <h2>{authUser?.username || 'Conductor'}</h2>
          <p>{authUser?.email || 'Tu perfil se sincroniza con MongoDB.'}</p>
        </div>
      </section>

      <section className="profile-panel identity-panel car-profile-card">
        <div className="profile-avatar car-avatar">
          <Car size={34} />
        </div>
        <div className="car-profile-details">
          <span className="eyebrow"><Car size={16} /> Mi coche</span>
          <h2>{carSummary}</h2>
          <p>{carLicensePlate}</p>
        </div>
        <button type="button" className="secondary-button car-edit-button" onClick={openCarModal}>
          <Pencil size={17} />
          Editar datos del coche
        </button>
      </section>

      <section className="profile-grid">
        <div className="profile-panel">
          <div className="panel-heading">
            <UserCog size={20} />
            <h2>Datos del usuario</h2>
          </div>
          <label className="field">
            <span><Users size={16} /> ID de conductor</span>
            <input value={authUser?.username || ''} disabled />
          </label>
          <label className="field">
            <span><Mail size={16} /> Correo</span>
            <input value={authUser?.email || ''} disabled />
          </label>
          <label className="field">
            <span><Lock size={16} /> Rol</span>
            <input value={authUser?.role === 'admin' ? 'Administrador' : 'Usuario'} disabled />
          </label>
          <label className="field">
            <span><Route size={16} /> Tiempo maximo caminando</span>
            <input
              type="number"
              min="2"
              max="60"
              value={userSettings.maxWalkingMinutes}
              onChange={(event) => updateUserSetting('maxWalkingMinutes', Number(event.target.value))}
            />
          </label>
          <label className="field">
            <span><Navigation size={16} /> Preferencia de ruta</span>
            <select
              value={userSettings.routeMode}
              onChange={(event) => updateUserSetting('routeMode', event.target.value)}
            >
              <option value="walking">A pie</option>
              <option value="fastest">Mas rapida</option>
              <option value="accessible">Accesible</option>
            </select>
          </label>
        </div>

        <div className="profile-panel">
          <div className="panel-heading">
            <Settings size={20} />
            <h2>Configuracion</h2>
          </div>
          <div className="settings-row theme-setting">
            <span><Sun size={17} /> Apariencia</span>
            <button
              type="button"
              className={`theme-button ${isDarkTheme ? 'dark' : 'light'}`}
              onClick={onToggleTheme}
              aria-label={isDarkTheme ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={isDarkTheme ? 'Modo claro' : 'Modo oscuro'}
            >
              {isDarkTheme ? <Moon size={22} /> : <Sun size={22} />}
            </button>
          </div>
          {[
            ['notifyMessages', 'Avisos del chat', <Bell size={17} />],
            ['shareLocation', 'Compartir ubicacion aproximada', <Crosshair size={17} />],
            ['autoSavePlace', 'Recordar ultima plaza automaticamente', <MapPin size={17} />],
            ['aiModerationHints', 'Sugerencias de moderacion IA', <ShieldCheck size={17} />],
          ].map(([key, label, icon]) => (
            <label key={key} className="settings-row">
              <span>{icon}{label}</span>
              <input
                type="checkbox"
                checked={userSettings[key]}
                onChange={(event) => updateUserSetting(key, event.target.checked)}
              />
            </label>
          ))}
        </div>

        <div className="profile-panel saved-place-panel">
          <div className="panel-heading">
            <ParkingCircle size={20} />
            <h2>Plaza guardada</h2>
          </div>
          <strong>{savedParking?.name || 'Sin plaza guardada'}</strong>
          <p>{savedParking?.address || 'Todavia no has guardado donde esta el coche.'}</p>
          {savedParking?.savedAt && (
            <small>
              Guardado: {new Date(savedParking.savedAt).toLocaleString('es-ES', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </small>
          )}
          <div className="profile-actions">
            <button type="button" className="secondary-button" onClick={() => onChangeSection('parking')}>
              <MapIcon size={17} />
              Ver mapa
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

        <div className="profile-panel">
          <div className="panel-heading">
            <Lock size={20} />
            <h2>Privacidad y estado</h2>
          </div>
          <div className="stat-grid">
            {profileStats.map((item) => (
              <div className="stat" key={item.label}>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
          <p className="panel-copy">
            Los ajustes se guardan tambien en localStorage como respaldo si la base de datos no responde.
          </p>
          <button type="button" className="secondary-button logout-button" onClick={onLogout}>
            <LogOut size={17} />
            Cerrar sesion
          </button>
        </div>
      </section>

      {isCarModalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            closeCarModal()
          }
        }}>
          <form
            className="profile-modal car-modal"
            onSubmit={saveCarDraft}
            role="dialog"
            aria-modal="true"
            aria-labelledby="car-modal-title"
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow"><Car size={16} /> Mi coche</span>
                <h2 id="car-modal-title">Editar datos del coche</h2>
              </div>
              <button type="button" className="icon-button" onClick={closeCarModal} title="Cerrar">
                <X size={18} />
              </button>
            </div>
            <label className="field">
              <span><Tag size={16} /> Marca</span>
              <input
                value={carDraft.brand}
                maxLength={40}
                onChange={(event) => updateCarDraft('brand', event.target.value)}
                placeholder="Toyota"
                autoFocus
              />
            </label>
            <label className="field">
              <span><Car size={16} /> Modelo</span>
              <input
                value={carDraft.model}
                maxLength={60}
                onChange={(event) => updateCarDraft('model', event.target.value)}
                placeholder="Corolla"
              />
            </label>
            <label className="field">
              <span><Hash size={16} /> Matricula</span>
              <input
                value={carDraft.licensePlate}
                maxLength={16}
                onChange={(event) => updateCarDraft('licensePlate', event.target.value)}
                placeholder="1234 ABC"
              />
            </label>
            {carSaveError && <p className="modal-error">{carSaveError}</p>}
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={closeCarModal}
                disabled={isCarSaving}
              >
                Cancelar
              </button>
              <button type="submit" className="primary-button" disabled={isCarSaving}>
                <Check size={17} />
                {isCarSaving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
