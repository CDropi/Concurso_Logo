// Fases automáticas del concurso según la fecha y hora.
import { DEADLINE, VOTING_END, VOTING_START } from '../config.js'

// ---- Reloj ----
// En el modo de prueba se puede "adelantar" el reloj para ver cada fase.
const OFFSET_KEY = 'dma-concurso-demo-clock'
export const CLOCK_EVENT = 'dma-clock-change'

export function getClockOffset() {
  try { return Number(localStorage.getItem(OFFSET_KEY)) || 0 } catch { return 0 }
}
export function setSimulatedDate(date) {
  try {
    if (date) localStorage.setItem(OFFSET_KEY, String(date.getTime() - Date.now()))
    else localStorage.removeItem(OFFSET_KEY)
  } catch { /* */ }
  window.dispatchEvent(new Event(CLOCK_EVENT))
}

/**
 * Fases (las abre y cierra la app sola, según la fecha):
 *  entregas → hasta el cierre de entregas
 *  espera   → entregas cerradas, la votación aún no abre
 *  votacion → durante la ventana de votación
 *  cerrada  → votación cerrada (los votos se cuentan fuera de la app)
 */
export function phaseAt(now) {
  if (now < DEADLINE.getTime()) return 'entregas'
  if (now < VOTING_START.getTime()) return 'espera'
  if (now < VOTING_END.getTime()) return 'votacion'
  return 'cerrada'
}

// Formato corto en hora Colombia: "15 dic, 12:00 a. m."
export const fmt = (d) =>
  d.toLocaleString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** Partes de una cuenta regresiva: { d, h, m, s } */
export function parts(ms) {
  const t = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 }
}

export function countdown(ms) {
  if (ms <= 0) return 'unos segundos'
  const d = Math.floor(ms / 864e5)
  const h = Math.floor((ms % 864e5) / 36e5)
  const m = Math.floor((ms % 36e5) / 6e4)
  return (d ? `${d} d ` : '') + (d || h ? `${h} h ` : '') + `${m} min`
}
