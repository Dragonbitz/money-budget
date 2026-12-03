// Genera los iconos de la app (PNG) a partir de un dibujo SVG.
// Se ejecuta con: npm run icons
import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'

// pad = margen interior (los iconos "maskable" necesitan más margen porque Android los recorta)
const dibujo = (pad = 0, redondo = true) => {
  const s = 512
  const r = redondo ? 112 : 0
  const k = (512 - pad * 2) / 512
  const t = (v) => pad + v * k
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2c2c30"/><stop offset="1" stop-color="#18181a"/>
    </linearGradient>
    <linearGradient id="verde" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5BE39B"/><stop offset="1" stop-color="#22A563"/>
    </linearGradient>
  </defs>
  <rect width="${s}" height="${s}" rx="${r}" fill="url(#fondo)"/>
  <rect x="${t(96)}" y="${t(300)}" width="${64 * k}" height="${116 * k}" rx="${18 * k}" fill="#FF6B6B"/>
  <rect x="${t(184)}" y="${t(236)}" width="${64 * k}" height="${180 * k}" rx="${18 * k}" fill="#FF9F43"/>
  <rect x="${t(272)}" y="${t(172)}" width="${64 * k}" height="${244 * k}" rx="${18 * k}" fill="#5E9EFF"/>
  <rect x="${t(360)}" y="${t(96)}" width="${64 * k}" height="${320 * k}" rx="${18 * k}" fill="url(#verde)"/>
</svg>`
}

const png = (svg, size) => sharp(Buffer.from(svg)).resize(size, size).png().toBuffer()

await writeFile('public/favicon.svg', dibujo())
await writeFile('public/icon-192.png', await png(dibujo(), 192))
await writeFile('public/icon-512.png', await png(dibujo(), 512))
await writeFile('public/icon-maskable-512.png', await png(dibujo(56, false), 512))
// iOS no admite transparencia ni esquinas propias: él mismo las redondea
await writeFile('public/apple-touch-icon.png', await png(dibujo(0, false), 180))
console.log('Iconos generados en public/')
