import { DEMO, DEMO_ACCOUNTS, DEMO_PASSWORD, auth, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword } from '../lib/backend.js'
import { useState } from 'react'
import { ALLOWED_DOMAIN, ALLOW_SIGNUP } from '../config.js'

const ERRORS = {
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'Correo o contraseña incorrectos.',
  'auth/invalid-email': 'El correo no es válido.',
  'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Ingresa o recupera tu contraseña.',
  'auth/weak-password': 'La contraseña debe tener al menos 8 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e intenta de nuevo.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu internet.',
  'auth/operation-not-allowed': 'El ingreso con correo no está activado en Firebase.',
}
const errMsg = (e) => ERRORS[e?.code] || 'No se pudo completar. Intenta de nuevo.'

const isCorporate = (email) => !ALLOWED_DOMAIN || email.endsWith('@' + ALLOWED_DOMAIN)

export default function Login() {
  const [mode, setMode] = useState('login') // login | signup | reset
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [pass2, setPass2] = useState('')
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState({ text: '', ok: false })
  const [busy, setBusy] = useState(false)

  const go = (m) => { setMode(m); setMsg({ text: '', ok: false }); setPass(''); setPass2('') }

  async function submit(ev) {
    ev.preventDefault()
    if (busy) return
    const mail = email.trim().toLowerCase()
    if (!isCorporate(mail)) { setMsg({ text: `Usa tu correo corporativo @${ALLOWED_DOMAIN}.` }); return }
    if (mode !== 'reset' && pass.length < 8) { setMsg({ text: 'La contraseña debe tener al menos 8 caracteres.' }); return }
    if (mode === 'signup' && pass !== pass2) { setMsg({ text: 'Las contraseñas no coinciden.' }); return }

    setBusy(true)
    setMsg({ text: '' })
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, mail, pass)
      } else if (mode === 'signup') {
        const { user } = await createUserWithEmailAndPassword(auth, mail, pass)
        await sendEmailVerification(user)
      } else {
        await sendPasswordResetEmail(auth, mail)
        setMsg({ text: 'Si el correo tiene cuenta, te llegó un enlace para crear una nueva contraseña. Revisa también la carpeta de spam.', ok: true })
      }
    } catch (e) {
      setMsg({ text: errMsg(e) })
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'login' ? 'Iniciar sesión' : mode === 'signup' ? 'Crear cuenta' : 'Recuperar contraseña'
  const cta = mode === 'login' ? 'Ingresar' : mode === 'signup' ? 'Crear cuenta' : 'Enviar enlace'

  return (
    <div className="auth">
      <form className="authcard" onSubmit={submit} noValidate>
        <img className="authlogo" src="./dropi.jpg" alt="dropi · Dropi Marketing Agency" />
        <h1>{title}</h1>
        {mode === 'signup' && (
          <p className="note">Te enviaremos un correo para confirmar que la cuenta es tuya.</p>
        )}

        <label className="field">
          <span>Correo corporativo</span>
          <input type="email" autoComplete="username" inputMode="email" required
            placeholder={ALLOWED_DOMAIN ? `nombre@${ALLOWED_DOMAIN}` : 'nombre@empresa.com'}
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>

        {mode !== 'reset' && (
          <label className="field">
            <span>Contraseña</span>
            <div className="passrow">
              <input type={show ? 'text' : 'password'} required minLength={8}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={pass} onChange={(e) => setPass(e.target.value)} />
              <button type="button" className="peek" onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                {show ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </label>
        )}
        {mode === 'signup' && (
          <label className="field">
            <span>Repite la contraseña</span>
            <input type={show ? 'text' : 'password'} required autoComplete="new-password"
              value={pass2} onChange={(e) => setPass2(e.target.value)} />
          </label>
        )}

        <button className="btn full" type="submit" disabled={busy}>{busy ? 'Un momento…' : cta}</button>
        {msg.text && <p className={'note ' + (msg.ok ? 'okmsg' : 'err')} role="status">{msg.text}</p>}

        <div className="authlinks">
          {mode === 'login' && (
            <>
              <button type="button" className="link" onClick={() => go('reset')}>¿Olvidaste tu contraseña?</button>
              {ALLOW_SIGNUP && <button type="button" className="link" onClick={() => go('signup')}>Crear cuenta</button>}
            </>
          )}
          {mode !== 'login' && (
            <button type="button" className="link" onClick={() => go('login')}>Volver a iniciar sesión</button>
          )}
        </div>
        {DEMO && mode === 'login' && (
          <div className="demoacc">
            <p><b>Cuentas de prueba</b> · contraseña <code>{DEMO_PASSWORD}</code></p>
            {DEMO_ACCOUNTS.map((a) => (
              <button key={a.email} type="button" className="accbtn"
                onClick={() => { setEmail(a.email); setPass(DEMO_PASSWORD); setMsg({ text: '' }) }}>
                <span>{a.email}</span><small>{a.role}</small>
              </button>
            ))}
          </div>
        )}
        {mode === 'login' && !ALLOW_SIGNUP && (
          <p className="note small">¿No tienes cuenta? Pídela a quien organiza el concurso.</p>
        )}
      </form>
    </div>
  )
}
