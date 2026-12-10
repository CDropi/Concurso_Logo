import { useMemo, useState } from 'react'
import { db, doc, serverTimestamp, setDoc } from '../lib/backend.js'
import { VOTING_END, VOTING_START } from '../config.js'
import { countdown, fmt } from '../lib/schedule.js'
import { codeNum, hash, safeImg } from '../lib/utils.js'
import Lightbox from './Lightbox.jsx'

/**
 * Mesa de votación.
 * - locked = true: panel del jurado antes de la votación (ve los logos, aún no puede votar).
 * - locked = false: votación abierta (participantes y jurado).
 */
export default function Votacion({ user, entries, myVote, locked = false, isJurado = false, now }) {
  const [zoom, setZoom] = useState(null)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(null)
  const [msg, setMsg] = useState('')

  // Antes de votar (panel del jurado): en orden P1, P2, P3…
  // Durante la votación: orden aleatorio, distinto para cada persona y estable al recargar
  const list = useMemo(
    () => [...(entries ?? new Map())].sort(locked
      ? (a, b) => codeNum(a[1].code) - codeNum(b[1].code)
      : (a, b) => hash(user.uid + a[0]) - hash(user.uid + b[0])),
    [entries, user.uid, locked],
  )
  const current = pending ?? myVote?.entry ?? null
  const votedEntry = current && entries?.get(current)

  async function vote(id) {
    if (busy || locked) return
    if (id === user.uid) { setMsg('No puedes votar por tu propio diseño.'); return }
    setBusy(true)
    setPending(id)
    setMsg('')
    try {
      await setDoc(doc(db, 'votes', user.uid), { entry: id, at: serverTimestamp() })
    } catch (e) {
      setMsg(e?.code === 'permission-denied' ? 'La votación no está abierta o no puedes votar por esa propuesta.' : 'No se guardó tu voto. Intenta de nuevo.')
    } finally {
      setPending(null)
      setBusy(false)
    }
  }

  const n = list.length

  return (
    <section className="band panel">
      <div className="wrap">
        <div className="vhead">
          <div>
            <h2>{locked ? 'Panel del jurado' : 'Hora de votar'}</h2>
            <p className="sub wide">
              {locked
                ? 'Aquí aparecen las propuestas a medida que los participantes las envían. El voto se habilita solo cuando abra la votación.'
                : `Elige tu logo favorito. Las propuestas aparecen sin nombre y en orden aleatorio. Puedes cambiar tu voto hasta el ${fmt(new Date(VOTING_END.getTime() - 60000))}.`}
            </p>
          </div>
          <div className={'vstate' + (!locked && votedEntry ? ' ok' : '')} role="status">
            {locked ? (
              <>
                <small>La votación abre en</small>
                <strong>{countdown(VOTING_START.getTime() - now)}</strong>
                <span>{fmt(VOTING_START)}</span>
              </>
            ) : votedEntry ? (
              <>
                <small>Tu voto</small>
                <strong>{votedEntry.code}</strong>
                <span>Puedes cambiarlo mientras siga abierta</span>
              </>
            ) : (
              <>
                <small>{isJurado ? 'Jurado' : 'Participante'}</small>
                <strong>Aún no votas</strong>
                <span>Cierra en {countdown(VOTING_END.getTime() - now)}</span>
              </>
            )}
          </div>
        </div>
        {msg && <p className="note err" role="status">{msg}</p>}

        <p className="count">{n} {n === 1 ? 'propuesta' : 'propuestas'}</p>
        {n === 0 ? (
          <div className="empty">
            {locked ? 'Todavía no han llegado propuestas. Aparecerán aquí apenas se envíen.' : 'No hay propuestas para votar.'}
          </div>
        ) : (
          <div className="grid">
            {list.map(([id, e]) => {
              const own = id === user.uid
              const voted = !locked && current === id
              return (
                <article key={id} className={'card' + (voted ? ' voted' : '')}>
                  <button className="art" type="button" onClick={() => setZoom(e)} aria-label={'Ampliar propuesta ' + e.code}>
                    <img loading="lazy" alt={'Propuesta ' + e.code} src={safeImg(e.img)} />
                  </button>
                  <div className="meta">
                    <span className="code">{e.code}</span>
                    {own ? (
                      <span className="own">Tu propuesta · no puedes votarla</span>
                    ) : locked ? (
                      <span className="lockd">Votar · 15 dic</span>
                    ) : (
                      <button className={'btn' + (voted ? '' : ' ghost')} type="button" disabled={busy} onClick={() => vote(id)}>
                        {voted ? '✓ Tu voto' : 'Votar'}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
      {zoom && <Lightbox src={safeImg(zoom.img)} code={zoom.code} onClose={() => setZoom(null)} />}
    </section>
  )
}
