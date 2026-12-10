import { VOTING_END, VOTING_START } from '../config.js'
import { useNow } from '../lib/hooks.js'
import { fmt, parts } from '../lib/schedule.js'
import { safeImg } from '../lib/utils.js'

const pad = (n) => String(n).padStart(2, '0')

// Pantallas entre fases para participantes:
//  espera  → entregas cerradas, cuenta regresiva a la votación + su propuesta
//  cerrada → votación cerrada
export default function Espera({ phase, user, entries, myName, myVote }) {
  const now = useNow(1000) // la cuenta regresiva avanza cada segundo

  if (phase === 'espera') {
    const t = parts(VOTING_START.getTime() - now)
    const mine = entries?.get(user.uid)
    const units = [
      { v: t.d, l: t.d === 1 ? 'día' : 'días' },
      { v: pad(t.h), l: 'horas' },
      { v: pad(t.m), l: 'minutos' },
      { v: pad(t.s), l: 'segundos' },
    ]
    return (
      <section className="band panel">
        <div className="wrap">
          <h2>Las entregas cerraron</h2>
          <p className="sub wide">
            Gracias por participar. La votación se abre automáticamente el <b>{fmt(VOTING_START)}</b> y se cierra el{' '}
            <b>{fmt(new Date(VOTING_END.getTime() - 60000))}</b>.
          </p>

          <div className="cd" role="timer" aria-label="Tiempo para que abra la votación">
            <div className="cd-label">La votación abre en</div>
            <div className="cd-units">
              {units.map((u) => (
                <div key={u.l} className="cd-unit">
                  <strong>{u.v}</strong>
                  <small>{u.l}</small>
                </div>
              ))}
            </div>
          </div>

          {mine ? (
            <div className="mine">
              <div className="thumb"><img alt="Tu logo enviado" src={safeImg(mine.img)} /></div>
              <div className="grow">
                <div className="code">Tu propuesta: {mine.code}</div>
                <div className="note">
                  Enviada a nombre de <b>{myName?.name || 'ti'}</b>. Ya no se puede cambiar. En la votación aparecerá
                  solo como «{mine.code}», sin tu nombre.
                </div>
              </div>
            </div>
          ) : (
            <p className="note">No enviaste propuesta, pero puedes votar cuando abra la votación.</p>
          )}
        </div>
      </section>
    )
  }

  // Votación cerrada
  const voted = myVote?.entry && entries?.get(myVote.entry)
  return (
    <section className="band panel">
      <div className="wrap">
        <h2>La votación cerró</h2>
        <p className="sub wide">
          {voted ? <>Gracias por votar. Tu voto fue para <b>{voted.code}</b>. </> : 'Gracias por participar. '}
          Estamos contando los votos.
        </p>
      </div>
    </section>
  )
}
