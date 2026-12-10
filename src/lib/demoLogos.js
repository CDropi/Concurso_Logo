// Logos de EJEMPLO para el modo de prueba (no son propuestas reales)
const svg = (body) =>
  'data:image/svg+xml;base64,' +
  btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${body}</svg>`)

const font = "font-family='Arial Black,Arial,sans-serif' font-weight='900'"

export const DEMO_LOGOS = [
  svg(`<circle cx="200" cy="170" r="110" fill="#ff6a13"/><text x="200" y="200" text-anchor="middle" ${font} font-size="96" fill="#111">DMA</text><text x="200" y="340" text-anchor="middle" font-family="Arial" font-size="26" letter-spacing="6" fill="#111">AGENCY</text>`),
  svg(`<rect x="70" y="70" width="260" height="260" rx="60" fill="#111"/><path d="M140 140h70a60 60 0 0 1 0 120h-70z" fill="#ff6a13"/><circle cx="268" cy="150" r="18" fill="#fff"/>`),
  svg(`<path d="M200 40 360 340H40z" fill="none" stroke="#ff6a13" stroke-width="34" stroke-linejoin="round"/><text x="200" y="300" text-anchor="middle" ${font} font-size="64" fill="#ff6a13">M</text>`),
  svg(`<circle cx="150" cy="200" r="90" fill="#111"/><circle cx="250" cy="200" r="90" fill="#ff6a13" fill-opacity=".85"/><text x="200" y="360" text-anchor="middle" ${font} font-size="40" fill="#111">dropi ma</text>`),
]
