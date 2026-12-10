import { DEMO, auth, collection, db, doc, onAuthStateChanged, onSnapshot } from './backend.js'
import { CLOCK_EVENT, getClockOffset } from './schedule.js'
import { useEffect, useState } from 'react'

export function useAuthUser() {
  const [state, setState] = useState({ user: null, loading: true })
  useEffect(() => onAuthStateChanged(auth, (user) => setState({ user, loading: false })), [])
  return state
}

/** Escucha un documento. `path` null = no escuchar. Devuelve undefined mientras carga, null si no existe. */
export function useDocData(path) {
  const [data, setData] = useState(undefined)
  useEffect(() => {
    if (!path) { setData(undefined); return }
    return onSnapshot(
      doc(db, path),
      (s) => setData(s.exists() ? s.data() : null),
      () => setData(null),
    )
  }, [path])
  return data
}

/** Escucha una colección completa como Map(id → data). */
export function useCollectionMap(path) {
  const [data, setData] = useState(undefined)
  useEffect(() => {
    if (!path) { setData(undefined); return }
    return onSnapshot(
      collection(db, path),
      (s) => setData(new Map(s.docs.map((d) => [d.id, d.data()]))),
      () => setData(new Map()),
    )
  }, [path])
  return data
}

/** Hora actual (con el reloj simulado del modo de prueba), actualizada cada `ms`. */
export function useNow(ms = 30000) {
  const read = () => Date.now() + (DEMO ? getClockOffset() : 0)
  const [now, setNow] = useState(read)
  useEffect(() => {
    const tick = () => setNow(read())
    const t = setInterval(tick, ms)
    window.addEventListener(CLOCK_EVENT, tick)
    window.addEventListener('storage', tick)
    return () => { clearInterval(t); window.removeEventListener(CLOCK_EVENT, tick); window.removeEventListener('storage', tick) }
  }, [ms])
  return now
}
