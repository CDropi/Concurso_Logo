// ============================================================
//  CONFIGURACIÓN DEL CONCURSO — edita aquí
// ============================================================

// ---- CALENDARIO (hora Colombia, -05:00). Las fases cambian solas con estas fechas. ----
// Si cambias una fecha, cámbiala también en firestore.rules (funciones de horario).

// Cierre de entregas: 14 de diciembre de 2026, 6:00 p.m.
export const DEADLINE = new Date('2026-12-18T23:59:59-05:00')
// Apertura de la votación: 15 de diciembre de 2026, 12:00 a.m. (medianoche)
export const VOTING_START = new Date('2026-12-19T00:00:00-05:00')
// Cierre de la votación: 15 de diciembre de 2026, 11:59 p.m. (fin del día)
export const VOTING_END = new Date('2026-12-20T00:00:00-05:00')

// Correos del JURADO: ven siempre los logos recibidos (sin nombres) y solo votan.
// No pueden subir propuestas. Las fases las abre y cierra la app sola: no hay administrador.
// DEBEN ser los mismos que pongas en firestore.rules (función isJurado).
export const JURADO_EMAILS = [
  'daniel.sicard@dropi.co',
  'lucho.ceo@dropi.co',
  'gianni.garay@dropi.co',
  'laura.sanchez@dropi.co'
]

// Dominio del correo corporativo. Solo estos correos pueden crear cuenta e ingresar.
// Debe coincidir con la función allowed() de firestore.rules.
export const ALLOWED_DOMAIN = 'dropi.co'

// true: cada persona crea su cuenta con su correo corporativo (y lo confirma por email).
// false: solo ingresan cuentas creadas por la organización en Firebase → Authentication.
export const ALLOW_SIGNUP = true

// Peso máximo del archivo que sube el participante (antes de comprimir)
export const MAX_UPLOAD_MB = 10

// Modo de prueba: se activa solo mientras src/firebase-config.js tenga 'PEGA_AQUI'.
// Pon true para forzarlo aunque Firebase ya esté configurado.
export const FORCE_DEMO = false
