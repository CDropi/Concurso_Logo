// Número de cada propuesta: P1, P2, P3… (consecutivo, se asigna al enviar)
export const codeFor = (n) => 'P' + n
// Para ordenar P1, P2… P10 correctamente
export const codeNum = (code) => Number(String(code).replace(/\D/g, '')) || 0

// Hash simple para barajar las propuestas distinto para cada votante (y estable al recargar)
export function hash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// Solo mostramos imágenes guardadas como data URL de imagen
export const safeImg = (src) => (typeof src === 'string' && /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/.test(src) ? src : '')

/** Cuenta votos válidos: la propuesta existe y no es propia. */
export function tally(votes, entries) {
  const t = new Map()
  let total = 0
  for (const [voter, v] of votes ?? []) {
    const e = v?.entry
    if (!entries?.has(e) || e === voter) continue
    t.set(e, (t.get(e) || 0) + 1)
    total++
  }
  return { t, total }
}
