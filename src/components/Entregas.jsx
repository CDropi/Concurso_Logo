import { db, deleteDoc, doc, runTransaction, serverTimestamp, setDoc } from '../lib/backend.js'
import { useEffect, useRef, useState } from 'react'
import { compressLogo, validateFile } from '../lib/image.js'
import { codeFor, safeImg } from '../lib/utils.js'

export default function Entregas({ user, entries, myName }) {
  const mine = entries?.get(user.uid)
  const [name, setName] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [msg, setMsg] = useState('')
  const [notice, setNotice] = useState('') // aviso sobre la propuesta enviada (fuera del formulario)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [sure, setSure] = useState(false)
  const [editing, setEditing] = useState(false) // true = mostrar el formulario aunque ya haya propuesta
  const input = useRef(null)
  const nameInput = useRef(null)

  // Rellena el nombre guardado la primera vez que llega
  useEffect(() => {
    if (myName?.name && !name) setName(myName.name)
  }, [myName])

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  // El formulario se ve si aún no hay propuesta, o si la persona pidió reemplazarla
  const showForm = !mine || editing

  useEffect(() => {
    if (editing) nameInput.current?.focus()
  }, [editing])

  function resetFile() {
    setFile(null)
    setPreview('')
    if (input.current) input.current.value = ''
  }

  function pick(f) {
    const err = validateFile(f)
    if (err) { setMsg(err); return }
    setMsg('')
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  function startReplace() {
    setSure(false)
    setNotice('')
    setMsg('')
    setName(myName?.name || name)
    resetFile()
    setEditing(true)
  }

  function cancelReplace() {
    setEditing(false)
    setMsg('')
    setName(myName?.name || '')
    resetFile()
  }

  async function submit(ev) {
    ev.preventDefault()
    if (busy) return
    const clean = name.trim().replace(/\s+/g, ' ')
    if (clean.length < 3) { setMsg('Escribe tu nombre completo.'); return }
    if (!file && !mine) { setMsg('Elige el archivo de tu logo.'); return }
    if (!file && clean === myName?.name) { setMsg('Elige el nuevo archivo o cambia tu nombre.'); return }
    setBusy(true)
    setMsg(file ? 'Comprimiendo y subiendo…' : 'Guardando…')
    try {
      if (clean !== myName?.name) {
        await setDoc(doc(db, 'names', user.uid), { name: clean, email: user.email })
      }
      if (file) {
        const img = await compressLogo(file)
        const entryRef = doc(db, 'entries', user.uid)
        if (mine) {
          // Reemplazo: conserva su número
          await setDoc(entryRef, { code: mine.code, img, updatedAt: serverTimestamp() })
        } else {
          // Propuesta nueva: toma el siguiente número del contador (P1, P2, P3…)
          // en una transacción, para que dos envíos simultáneos no repitan número
          const counterRef = doc(db, 'meta', 'contador')
          await runTransaction(db, async (tx) => {
            const c = await tx.get(counterRef)
            const n = (c.exists() ? c.data().n : 0) + 1
            tx.set(counterRef, { n })
            tx.set(entryRef, { code: codeFor(n), img, updatedAt: serverTimestamp() })
          })
        }
      }
      resetFile()
      setMsg('')
      setEditing(false) // al enviar, se oculta el formulario
      setNotice(!mine ? '¡Listo! Tu propuesta quedó registrada.' : file ? '¡Propuesta reemplazada!' : 'Nombre actualizado.')
    } catch (e) {
      setMsg(e?.code === 'permission-denied' ? 'La recepción de propuestas está cerrada o no tienes permiso.' : e?.message || 'No se pudo enviar. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  async function withdraw() {
    if (!sure) { setSure(true); return }
    setSure(false)
    setBusy(true)
    try {
      await deleteDoc(doc(db, 'entries', user.uid))
      await deleteDoc(doc(db, 'names', user.uid))
      setName('')
      resetFile()
      setEditing(false)
      setNotice('')
      setMsg('Retiraste tu propuesta. Puedes enviar una nueva hasta el cierre.')
    } catch {
      setNotice('No se pudo retirar la propuesta. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const real = [...(entries ?? new Map()).keys()].filter((id) => !id.startsWith('ejemplo-')).length

  return (
    <section className="band panel">
      <div className="wrap">
        <h2>{mine ? 'Tu propuesta' : 'Sube tu propuesta'}</h2>
        <p className="sub wide">
          {real} {real === 1 ? 'propuesta recibida' : 'propuestas recibidas'} hasta ahora. Se permite una propuesta por
          persona y puedes reemplazarla hasta el cierre.
        </p>

        {mine && (
          <div className={'mine' + (editing ? ' dim' : '')}>
            <div className="thumb"><img alt="Tu logo enviado" src={safeImg(mine.img)} /></div>
            <div className="grow">
              <div className="code">Tu propuesta: {mine.code}</div>
              <div className="note">
                Enviada a nombre de <b>{myName?.name || 'ti'}</b>. En la votación aparecerá solo como «{mine.code}».
              </div>
              {notice && <div className="okmsg note" role="status">{notice}</div>}
            </div>
            {!editing && (
              <div className="row">
                <button className="btn" type="button" onClick={startReplace} disabled={busy}>
                  Reemplazar propuesta
                </button>
                <button className={'btn ghost' + (sure ? ' danger' : '')} type="button" onClick={withdraw} disabled={busy}>
                  {sure ? '¿Seguro? Clic para retirar' : 'Retirar propuesta'}
                </button>
                {sure && (
                  <button className="link" type="button" onClick={() => setSure(false)}>Cancelar</button>
                )}
              </div>
            )}
          </div>
        )}

        {showForm && (
          <form className="form" onSubmit={submit} noValidate>
            <div>
              {mine && <p className="editing-hint">Reemplazar tu propuesta «{mine.code}»: sube el nuevo logo o corrige tu nombre.</p>}
              <label className="field">
                <span>Tu nombre completo</span>
                <input ref={nameInput} type="text" maxLength={80} autoComplete="name" placeholder="Ej.: Laura Gómez"
                  value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <p className="note">Tu nombre no se muestra en la votación. Solo se revela para identificar a los ganadores.</p>
              <div className="row mt">
                <button className="btn" type="submit" disabled={busy}>
                  {mine ? 'Guardar cambios' : 'Enviar propuesta'}
                </button>
                {mine && (
                  <button className="btn ghost" type="button" onClick={cancelReplace} disabled={busy}>Cancelar</button>
                )}
                <span className="note" role="status">{msg}</span>
              </div>
              <p className="privacy">
                Formatos: PNG, JPG, WEBP o SVG. Sube el logo <b>sin tu nombre, firma ni marca de agua</b> dentro de la
                imagen para que la votación sea justa. Si tiene fondo transparente, se conserva.
              </p>
            </div>
            <div
              className={'drop' + (over ? ' over' : '')}
              role="button"
              tabIndex={0}
              onClick={() => input.current?.click()}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click() } }}
              onDragOver={(e) => { e.preventDefault(); setOver(true) }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]) }}
            >
              <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => pick(e.target.files[0])} />
              {preview ? (
                <div>
                  <img alt="Vista previa de tu logo" src={preview} />
                  <div className="note">{file?.name} · clic para cambiar</div>
                </div>
              ) : (
                <div>
                  <div className="big">{mine ? 'Arrastra tu nuevo logo aquí' : 'Arrastra tu logo aquí'}</div>
                  <div className="note">o haz clic para elegir el archivo</div>
                </div>
              )}
            </div>
          </form>
        )}

      </div>
    </section>
  )
}
