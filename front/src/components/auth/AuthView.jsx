import {
  CarFront,
  Clock,
  KeyRound,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Star,
  User,
  UserPlus,
} from 'lucide-react'
import { useState } from 'react'
import heroImage from '../../assets/hero.png'
import parkKingLogo from '../../assets/parKing_logo.png'

export function AuthView({ user }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
  })
  const isRegister = mode === 'register'

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function submit(event) {
    event.preventDefault()
    if (isRegister) {
      user.register(form)
      return
    }

    user.login({ email: form.email, password: form.password })
  }

  return (
    <main className="auth-view">
      <img className="auth-brand-mark" src={heroImage} alt="" aria-hidden="true" />
      <div className="auth-motion-map" aria-hidden="true">
        <span className="auth-road road-one" />
        <span className="auth-road road-two" />
        <span className="auth-road road-three" />
        <span className="auth-vehicle vehicle-one" />
        <span className="auth-vehicle vehicle-two" />
        <span className="auth-vehicle vehicle-three" />
      </div>

      <section className="auth-content">
        <div className="auth-story">
          <div className="auth-logo-lockup">
            <img src={parkKingLogo} alt="ParKing" />
            <span>ParKing</span>
          </div>
          <span className="eyebrow"><MapPin size={17} /> Parking urbano en Madrid</span>
          <h1>Aparca antes, camina menos y evita dar vueltas</h1>
          <p>
            Busca por calle o barrio, guarda tus plazas favoritas y habla con conductores de la zona
            para moverte por Madrid con mas criterio.
          </p>
          <div className="auth-value-grid">
            <span><CarFront size={18} /> Parkings cercanos</span>
            <span><MessageCircle size={18} /> Chat por barrio</span>
            <span><ShieldCheck size={18} /> Moderacion segura</span>
          </div>
        </div>

        <div className="auth-product-preview">
          <div className="preview-header">
            <div>
              <span className="eyebrow"><CarFront size={15} /> Demo en directo</span>
              <strong>Encuentra parking antes de llegar</strong>
            </div>
            <span className="preview-live">Madrid</span>
          </div>

          <div className="preview-search">
            <span><MapPin size={16} /> Calle Alcala</span>
            <small>Ordenado por cercania</small>
          </div>

          <div className="preview-map">
            <span className="preview-zone">Zona buscada</span>
            <span className="preview-pin main">P</span>
            <span className="preview-pin secondary">G</span>
            <span className="preview-route" />
            <div className="preview-map-note">
              <strong>450 m</strong>
              <small>parking recomendado</small>
            </div>
          </div>

          <div className="preview-stats">
            <span><strong>2 min</strong> andando</span>
            <span><strong>111</strong> plazas</span>
            <span><strong>24h</strong> abierto</span>
          </div>

          <div className="preview-list">
            <div>
              <span className="type-pill paid">Pago</span>
              <strong>Recoletos</strong>
              <small><Clock size={13} /> 450 m / abierto ahora</small>
            </div>
            <div>
              <span className="type-pill free">Gratis</span>
              <strong>Plaza Mayor</strong>
              <small><Clock size={13} /> 1.2 km / favorito frecuente</small>
            </div>
          </div>
        </div>
      </section>

      <section className="auth-panel" aria-label={isRegister ? 'Registro' : 'Inicio de sesion'}>
        <div className="section-heading auth-heading">
          <div>
            <span className="eyebrow"><KeyRound size={17} /> Acceso seguro</span>
            <h2>{isRegister ? 'Crear cuenta' : 'Iniciar sesion'}</h2>
          </div>
        </div>

        <div className="segmented auth-switch">
          <button
            type="button"
            className={!isRegister ? 'active' : ''}
            onClick={() => setMode('login')}
          >
            Entrar
          </button>
          <button
            type="button"
            className={isRegister ? 'active' : ''}
            onClick={() => setMode('register')}
          >
            Registro
          </button>
        </div>

        <form className="auth-form" onSubmit={submit}>
          {isRegister && (
            <label className="field">
              <span><User size={16} /> Nombre de usuario</span>
              <input
                value={form.username}
                onChange={(event) => updateField('username', event.target.value)}
                minLength={3}
                maxLength={40}
                required
              />
            </label>
          )}

          <label className="field">
            <span><Mail size={16} /> Correo</span>
            <input
              type="email"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              required
            />
          </label>

          <label className="field">
            <span><KeyRound size={16} /> Contrasena</span>
            <input
              type="password"
              value={form.password}
              onChange={(event) => updateField('password', event.target.value)}
              minLength={8}
              required
            />
          </label>

          {user.authError && (
            <p className="auth-error">{user.authError}</p>
          )}

          <button type="submit" className="primary-button auth-submit" disabled={user.isAuthLoading}>
            {isRegister ? <UserPlus size={18} /> : <LogIn size={18} />}
            {user.isAuthLoading ? 'Procesando...' : isRegister ? 'Registrarme' : 'Entrar'}
          </button>
        </form>

        <div className="auth-trust-row">
          <span><ShieldCheck size={15} /> Contrasena cifrada</span>
          <span><Star size={15} /> Perfil sincronizado</span>
        </div>
      </section>
    </main>
  )
}
