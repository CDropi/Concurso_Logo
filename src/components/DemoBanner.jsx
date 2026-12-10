import { useState } from 'react'
import { DEMO, resetDemo } from '../lib/backend.js'
import { useNow } from '../lib/hooks.js'
import { phaseAt, setSimulatedDate } from '../lib/schedule.js'

// Fechas para probar cada fase sin esperar al día real
const SIMS = [
  { k: 'real', label: 'Fecha real', date: null },
  { k: 'entregas', label: 'Entregas', date: '2026-12-10T10:00:00-05:00' },
  { k: 'espera', label: 'Entregas cerradas', date: '2026-12-14T20:00:00-05:00' },
  { k: 'votacion', label: 'Votación', date: '2026-12-15T10:00:00-05:00' },
  { k: 'cierre', label: 'Votación cerrada', date: '2026-12-16T09:00:00-05:00' },
]

// Franja visible solo en modo de prueba
export default function DemoBanner() {
  const [sure, setSure] = useState(false)
  const [sim, setSim] = useState('real')
  const now = useNow(15000)
  if (!DEMO) return null
  return (
    <div className="demobar" role="note">
      <span>
        <b>Modo de prueba.</b> Firebase aún no está conectado: los datos se guardan solo en este navegador y los 4
        logos iniciales son de ejemplo.
      </span>
      <div className="row">
        <span className="note">Simular fecha:</span>
        <div className="seg sm" role="group" aria-label="Simular fecha">
          {SIMS.map((s) => (
            <button key={s.k} type="button" aria-pressed={sim === s.k}
              onClick={() => { setSim(s.k); setSimulatedDate(s.date ? new Date(s.date) : null) }}>
              {s.label}
            </button>
          ))}
        </div>
        <button type="button" className="link" onClick={() => (sure ? (setSimulatedDate(null), resetDemo()) : setSure(true))}>
          {sure ? '¿Borrar todo? Clic de nuevo' : 'Reiniciar prueba'}
        </button>
      </div>
      <span className="note">
        Hora simulada: {new Date(now).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'medium', timeStyle: 'short' })} · fase: {phaseAt(now)}
      </span>
    </div>
  )
}
