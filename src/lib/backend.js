// ============================================================
//  Capa de datos: Firebase real o MODO DE PRUEBA local.
//  Los componentes importan todo desde aquí, nunca de 'firebase/*'.
//
//  El modo de prueba se activa solo mientras src/firebase-config.js
//  tenga los valores 'PEGA_AQUI' (o si FORCE_DEMO = true en config.js).
//  Los datos de prueba viven en el navegador (localStorage): cada
//  persona/computador ve los suyos. Nada se comparte entre equipos.
// ============================================================
import * as fa from 'firebase/auth'
import * as fs from 'firebase/firestore'
import { auth as fbAuth, db as fbDb } from '../firebase.js'
import { firebaseConfig } from '../firebase-config.js'
import { FORCE_DEMO, JURADO_EMAILS } from '../config.js'
import { DEMO_LOGOS } from './demoLogos.js'
import { getClockOffset, phaseAt } from './schedule.js'

export const DEMO = FORCE_DEMO || !firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith('PEGA')

// ---------- Cuentas de prueba ----------
export const DEMO_PASSWORD = 'Prueba2026'
export const DEMO_ACCOUNTS = [
  { email: 'jurado@dropi.co', role: 'Jurado (solo vota)' },
  { email: 'participante1@dropi.co', role: 'Participante' },
  { email: 'participante2@dropi.co', role: 'Participante' },
]
export const DEMO_JURADO = 'jurado@dropi.co'

const KEY = 'dma-concurso-demo-v2'
const SESSION = 'dma-concurso-demo-session'

function seed() {
  const users = {}
  DEMO_ACCOUNTS.forEach((a, i) => { users[a.email] = { uid: 'u-demo-' + i, pass: DEMO_PASSWORD } })
  const docs = {}
  DEMO_LOGOS.forEach((img, i) => {
    docs['entries/ejemplo-' + i] = { code: 'P' + (i + 1), img, updatedAt: Date.now() }
  })
  docs['meta/contador'] = { n: DEMO_LOGOS.length }
  return { users, docs }
}

let store = (() => {
  if (!DEMO) return null
  try { return JSON.parse(localStorage.getItem(KEY)) || seed() } catch { return seed() }
})()
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)) } catch { /* lleno o bloqueado */ } }
if (DEMO) save()

export function resetDemo() {
  store = seed()
  save()
  try { sessionStorage.removeItem(SESSION) } catch { /* */ }
  window.location.reload()
}

// ---------- Auth simulado ----------
// La sesión va en sessionStorage: cada pestaña puede tener un usuario distinto
// (útil para probar con dos cuentas a la vez).
const authSubs = new Set()
const mkUser = (email) => {
  const u = store.users[email]
  return u && { uid: u.uid, email, emailVerified: true }
}
let current = (() => {
  if (!DEMO) return null
  try { const e = sessionStorage.getItem(SESSION); return e ? mkUser(e) : null } catch { return null }
})()
const setCurrent = (u) => {
  current = u
  try { u ? sessionStorage.setItem(SESSION, u.email) : sessionStorage.removeItem(SESSION) } catch { /* */ }
  authSubs.forEach((cb) => cb(current))
}
const fail = (code) => { const e = new Error(code); e.code = code; throw e }
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms))

const demoAuth = {
  onAuthStateChanged(_a, cb) { authSubs.add(cb); setTimeout(() => cb(current), 0); return () => authSubs.delete(cb) },
  async signInWithEmailAndPassword(_a, email, pass) {
    await wait()
    const u = store.users[email.toLowerCase()]
    if (!u || u.pass !== pass) fail('auth/invalid-credential')
    setCurrent(mkUser(email.toLowerCase()))
    return { user: current }
  },
  async createUserWithEmailAndPassword(_a, email, pass) {
    await wait()
    const e = email.toLowerCase()
    if (store.users[e]) fail('auth/email-already-in-use')
    store.users[e] = { uid: 'u-' + Math.random().toString(36).slice(2, 10), pass }
    save()
    setCurrent(mkUser(e))
    return { user: current }
  },
  async sendEmailVerification() { await wait() },
  async sendPasswordResetEmail() { await wait() },
  async signOut() { setCurrent(null) },
}

// ---------- Firestore simulado ----------
const dataSubs = new Set()
const isJuradoNow = () => !!current && (current.email === DEMO_JURADO || JURADO_EMAILS.map((e) => e.toLowerCase()).includes(current.email))
const phaseNow = () => phaseAt(Date.now() + getClockOffset())
const denied = () => fail('permission-denied')

function snapFor(l) {
  if (l.col) {
    const pre = l.path + '/'
    const docs = Object.keys(store.docs)
      .filter((p) => p.startsWith(pre) && !p.slice(pre.length).includes('/'))
      .map((p) => { const d = store.docs[p]; return { id: p.slice(pre.length), data: () => d } })
    return { docs }
  }
  const d = store.docs[l.path]
  return { id: l.path.split('/').pop(), exists: () => d !== undefined, data: () => d }
}
const emit = () => dataSubs.forEach((l) => l.next(snapFor(l)))

// Otra pestaña cambió los datos → refrescar esta
if (DEMO) {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    try { store = JSON.parse(e.newValue) || seed() } catch { return }
    emit()
  })
}

// Mismas reglas básicas que firestore.rules, para que la prueba se comporte igual
function checkWrite(path, data) {
  const [col, id] = path.split('/')
  if (!current) denied()
  const ph = phaseNow()
  if (col === 'entries' || col === 'names') {
    // El jurado no sube propuestas; nadie cambia la de otro; solo antes del cierre
    if (isJuradoNow() || id !== current.uid || ph !== 'entregas') denied()
    return
  }
  if (col === 'meta') {
    // Contador de propuestas: solo participantes, antes del cierre, y de uno en uno
    const prev = store.docs['meta/contador']?.n || 0
    if (id !== 'contador' || isJuradoNow() || ph !== 'entregas' || data?.n !== prev + 1) denied()
    return
  }
  if (col === 'votes') {
    if (id !== current.uid || ph !== 'votacion') denied()
    if (data && (data.entry === current.uid || !store.docs['entries/' + data.entry])) denied()
    return
  }
  denied()
}

const demoFs = {
  doc: (_db, ...seg) => ({ path: seg.join('/') }),
  collection: (_db, ...seg) => ({ path: seg.join('/'), col: true }),
  serverTimestamp: () => Date.now(),
  async setDoc(ref, data) {
    await wait(150)
    checkWrite(ref.path, data)
    store.docs[ref.path] = JSON.parse(JSON.stringify(data))
    save()
    emit()
  },
  async deleteDoc(ref) {
    await wait(150)
    checkWrite(ref.path, null)
    delete store.docs[ref.path]
    save()
    emit()
  },
  // Transacción simple: lee, y aplica todas las escrituras juntas (o ninguna)
  async runTransaction(_db, fn) {
    await wait(150)
    const ops = []
    const tx = {
      get: async (ref) => snapFor({ ...ref, col: false }),
      set: (ref, data) => { ops.push([ref.path, data]); return tx },
    }
    const out = await fn(tx)
    ops.forEach(([path, data]) => checkWrite(path, data))
    ops.forEach(([path, data]) => { store.docs[path] = JSON.parse(JSON.stringify(data)) })
    save()
    emit()
    return out
  },
  onSnapshot(ref, next) {
    const l = { ...ref, next }
    dataSubs.add(l)
    setTimeout(() => dataSubs.has(l) && next(snapFor(l)), 0)
    return () => dataSubs.delete(l)
  },
}

// ---------- Exportaciones (mismo uso que Firebase) ----------
const A = DEMO ? demoAuth : fa
const F = DEMO ? demoFs : fs
export const auth = DEMO ? {} : fbAuth
export const db = DEMO ? {} : fbDb

export const onAuthStateChanged = (...a) => A.onAuthStateChanged(...a)
export const signInWithEmailAndPassword = (...a) => A.signInWithEmailAndPassword(...a)
export const createUserWithEmailAndPassword = (...a) => A.createUserWithEmailAndPassword(...a)
export const sendEmailVerification = (...a) => A.sendEmailVerification(...a)
export const sendPasswordResetEmail = (...a) => A.sendPasswordResetEmail(...a)
export const signOut = (...a) => A.signOut(...a)

export const doc = (...a) => F.doc(...a)
export const collection = (...a) => F.collection(...a)
export const setDoc = (...a) => F.setDoc(...a)
export const deleteDoc = (...a) => F.deleteDoc(...a)
export const runTransaction = (...a) => F.runTransaction(...a)
export const onSnapshot = (...a) => F.onSnapshot(...a)
export const serverTimestamp = (...a) => F.serverTimestamp(...a)
