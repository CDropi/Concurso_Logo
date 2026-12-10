import { MAX_UPLOAD_MB } from '../config.js'

// Firestore admite documentos de hasta 1 MB, así que el logo se guarda comprimido
// como data URL (sin Firebase Storage, que exige el plan Blaze).
const LIMIT = 900_000 // caracteres del data URL
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']

const readAs = (file, how) =>
  new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result)
    r.onerror = () => rej(new Error('No se pudo leer el archivo'))
    r[how](file)
  })

const loadImg = (src) =>
  new Promise((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = () => rej(new Error('La imagen no se pudo abrir'))
    i.src = src
  })

export function validateFile(file) {
  if (!file) return 'Elige el archivo de tu logo.'
  if (!TYPES.includes(file.type)) return 'Usa un archivo PNG, JPG, WEBP o SVG.'
  if (file.size > MAX_UPLOAD_MB * 1048576) return `El archivo supera los ${MAX_UPLOAD_MB} MB.`
  return null
}

/** Devuelve un data URL listo para guardar (≤ ~900 KB). */
export async function compressLogo(file) {
  const src = await readAs(file, 'readAsDataURL')

  // SVG: se guarda tal cual si cabe (se muestra con <img>, que no ejecuta scripts)
  if (file.type === 'image/svg+xml' && src.length <= LIMIT) return src

  const img = await loadImg(src)
  const w0 = img.naturalWidth || 1200
  const h0 = img.naturalHeight || 1200
  for (const max of [1400, 1100, 900, 700]) {
    for (const q of [0.92, 0.85, 0.75]) {
      const k = Math.min(1, max / Math.max(w0, h0))
      const c = document.createElement('canvas')
      c.width = Math.round(w0 * k)
      c.height = Math.round(h0 * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      const out = c.toDataURL('image/webp', q) // WEBP conserva la transparencia
      if (out.length <= LIMIT) return out
    }
  }
  throw new Error('El logo es demasiado pesado incluso comprimido. Prueba con un archivo más liviano.')
}
