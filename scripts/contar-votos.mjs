// ============================================================
//  Conteo de votos — se corre en el computador de la organización,
//  después de que cierre la votación. La app no muestra resultados.
//
//  1. Firebase → Configuración del proyecto → Cuentas de servicio →
//     "Generar nueva clave privada". Guarda el archivo como
//     scripts/service-account.json  (¡NO lo subas a GitHub!)
//  2. npm run contar
// ============================================================
import { readFileSync, writeFileSync } from 'node:fs'
import { initializeApp, cert } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { tally } from '../src/lib/utils.js'

const keyPath = new URL('./service-account.json', import.meta.url)
let key
try {
  key = JSON.parse(readFileSync(keyPath, 'utf8'))
} catch {
  console.error('\nFalta scripts/service-account.json (ver instrucciones al inicio de este archivo).\n')
  process.exit(1)
}

initializeApp({ credential: cert(key) })
const db = getFirestore()

const [es, ns, vs] = await Promise.all([
  db.collection('entries').get(),
  db.collection('names').get(),
  db.collection('votes').get(),
])
const entries = new Map(es.docs.map((d) => [d.id, d.data()]))
const names = new Map(ns.docs.map((d) => [d.id, d.data()]))
const votes = new Map(vs.docs.map((d) => [d.id, d.data()]))

// Votos válidos: la propuesta existe y no es propia
const { t, total } = tally(votes, entries)
const rows = [...entries].map(([id, e]) => ({
  propuesta: e.code,
  votos: t.get(id) || 0,
  autor: names.get(id)?.name || '(sin nombre)',
  correo: names.get(id)?.email || '',
}))
rows.sort((a, b) => b.votos - a.votos)
let puesto = 0
let prev = -1
rows.forEach((r, i) => { if (r.votos !== prev) { puesto = i + 1; prev = r.votos } r.puesto = puesto })

console.log(`\nConcurso de logo DMA · ${entries.size} propuestas · ${votes.size} votos registrados · ${total} válidos\n`)
console.table(rows.map(({ puesto, propuesta, votos, autor, correo }) => ({ puesto, propuesta, votos, autor, correo })))

const csv = ['puesto,propuesta,votos,autor,correo', ...rows.map((r) =>
  [r.puesto, r.propuesta, r.votos, r.autor, r.correo].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n')
writeFileSync(new URL('./resultados.csv', import.meta.url), '﻿' + csv)
console.log('\nGuardado también en scripts/resultados.csv (se abre en Excel o Google Sheets).\n')
process.exit(0)
