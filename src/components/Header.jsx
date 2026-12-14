const STEPS = [
  { p: 'inicio', label: 'Inicio', date: '4 de diciembre' },
  { p: 'entregas', label: 'Entrega', date: '18 dic · hasta 11:59 p.m.' },
  { p: 'votacion', label: 'Votación', date: '19 de diciembre' },
  { p: 'resultados', label: 'Resultados', date: 'Premios a los 2 primeros' },
]
// Posición de cada fase en la línea de tiempo (espera = entre entrega y votación)
const POS = { entregas: 1, espera: 1.5, votacion: 2, cerrada: 3 }

export default function Header({ phase, user, role, onLogout }) {
  const cur = POS[phase] ?? -1
  return (
    <>
      {/* Barra superior delgada: marca + sesión */}
      <div className="topbar">
        <img className="brand" src="./dropi.jpg" alt="dropi · Dropi Marketing Agency" />
        {user && (
          <div className="userbar">
            {role && <span className="role">{role}</span>}
            <span className="note">{user.email}</span>
            <button className="btn ghost sm" type="button" onClick={onLogout}>Salir</button>
          </div>
        )}
      </div>

      {/* Banner a todo el ancho: título, personaje y fechas */}
      <header className="banner">
        <img className="banner-masc" src="./mascota-banner.jpg" alt="" aria-hidden="true" />
        <div className="banner-in">
          <h1 className="ttl">
            Concurso de creación del <span className="tag">logo</span>
          </h1>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.p} className={cur < 0 ? '' : i === cur ? 'on' : i < cur ? 'done' : ''}>
                <small>{s.label}</small>
                <strong>{s.date}</strong>
              </li>
            ))}
          </ol>
        </div>
      </header>
    </>
  )
}
