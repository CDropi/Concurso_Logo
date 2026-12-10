import { auth, sendEmailVerification, signOut } from '../lib/backend.js'
import { useState } from 'react'

// Pantalla para cuentas que aún no confirman su correo
export default function VerifyEmail({ user }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function resend() {
    setBusy(true)
    try {
      await sendEmailVerification(user)
      setMsg('Te enviamos otro correo. Revisa también la carpeta de spam.')
    } catch (e) {
      setMsg(e?.code === 'auth/too-many-requests' ? 'Espera unos minutos antes de pedir otro correo.' : 'No se pudo enviar el correo.')
    } finally {
      setBusy(false)
    }
  }

  async function check() {
    setBusy(true)
    await user.reload()
    if (user.emailVerified) {
      await user.getIdToken(true) // refresca el permiso para las reglas de Firestore
      window.location.reload()
    } else {
      setMsg('Todavía no aparece confirmado. Abre el enlace del correo y vuelve a intentar.')
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <div className="authcard">
        <img className="authlogo" src="./dropi.jpg" alt="dropi · Dropi Marketing Agency" />
        <h1>Confirma tu correo</h1>
        <p className="note">
          Enviamos un enlace a <b>{user.email}</b>. Ábrelo para activar tu cuenta y luego pulsa el botón.
        </p>
        <button className="btn full" type="button" onClick={check} disabled={busy}>Ya lo confirmé</button>
        <div className="authlinks">
          <button type="button" className="link" onClick={resend} disabled={busy}>Reenviar correo</button>
          <button type="button" className="link" onClick={() => signOut(auth)}>Usar otra cuenta</button>
        </div>
        {msg && <p className="note" role="status">{msg}</p>}
      </div>
    </div>
  )
}
