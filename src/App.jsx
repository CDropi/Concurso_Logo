import { auth, DEMO, DEMO_JURADO, signOut } from './lib/backend.js'
import { ALLOWED_DOMAIN, JURADO_EMAILS } from './config.js'
import { useAuthUser, useCollectionMap, useDocData, useNow } from './lib/hooks.js'
import { phaseAt } from './lib/schedule.js'
import Header from './components/Header.jsx'
import Login from './components/Login.jsx'
import DemoBanner from './components/DemoBanner.jsx'
import VerifyEmail from './components/VerifyEmail.jsx'
import Entregas from './components/Entregas.jsx'
import Votacion from './components/Votacion.jsx'
import Espera from './components/Espera.jsx'

export default function App() {
  const { user, loading } = useAuthUser()
  const okDomain = !ALLOWED_DOMAIN || user?.email?.toLowerCase().endsWith('@' + ALLOWED_DOMAIN)
  // Solo cuentas corporativas con el correo confirmado ven el concurso
  const u = user && okDomain && user.emailVerified ? user : null
  const uid = u?.uid

  const entries = useCollectionMap(u ? 'entries' : null)
  const myName = useDocData(uid ? 'names/' + uid : null)
  const myVote = useDocData(uid ? 'votes/' + uid : null)
  const now = useNow(15000)

  const email = u?.email?.toLowerCase()
  const isJurado = !!u && (JURADO_EMAILS.map((e) => e.toLowerCase()).includes(email) || (DEMO && email === DEMO_JURADO))
  // La app abre y cierra las fases sola, según la fecha
  const phase = phaseAt(now)

  // Primera pantalla: solo el inicio de sesión
  if (loading) return <div className="auth"><p className="note">Cargando…</p></div>
  if (!user || !okDomain) return <><Login /><DemoBanner /></>
  if (!user.emailVerified) return <VerifyEmail user={user} />

  let body
  if (entries === undefined) {
    body = <p className="band wrap note">Conectando con el concurso…</p>
  } else if (isJurado) {
    // JURADO: siempre ve los logos; vota solo cuando la votación está abierta
    body = phase === 'cerrada'
      ? <Espera phase="cerrada" user={u} entries={entries} myVote={myVote} />
      : <Votacion user={u} entries={entries} myVote={myVote} isJurado now={now} locked={phase !== 'votacion'} />
  } else {
    // PARTICIPANTE
    body = {
      entregas: <Entregas user={u} entries={entries} myName={myName} />,
      espera: <Espera phase="espera" user={u} entries={entries} myName={myName} />,
      votacion: <Votacion user={u} entries={entries} myVote={myVote} now={now} />,
      cerrada: <Espera phase="cerrada" user={u} entries={entries} myVote={myVote} />,
    }[phase]
  }

  return (
    <>
      <Header phase={phase} user={u} role={isJurado ? 'Jurado' : 'Participante'} onLogout={() => signOut(auth)} />
      <main>{body}</main>
      <footer>
        Dropi Marketing Agency · Concurso interno de logo 2026 · Votan todas las personas de la agencia, incluidos los CEOs.
      </footer>
      {/* Opciones del modo de prueba: al final para no tapar el diseño */}
      <DemoBanner />
    </>
  )
}
