/**
 * Genera el logo, el isotipo, los favicons y los íconos de EntradasYA!
 *
 *   npm run brand
 *
 * - Lee los colores de marca desde src/styles/theme.css (--brand-primary y
 *   --brand-complement), así no se duplican en ningún otro lugar.
 * - Convierte el texto a trazos con la fuente local Bricolage Grotesque 800,
 *   así los SVG no dependen de fuentes instaladas ni de internet.
 * - Escribe también src/components/brand/logo-paths.ts, que usa el componente <Logo />.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import opentype from 'opentype.js'
import sharp from 'sharp'
import pngToIco from 'png-to-ico'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const r = (p) => path.join(ROOT, p)

// ---------------------------------------------------------------------------
// 1. Colores desde theme.css
// ---------------------------------------------------------------------------
const themeCss = await fs.readFile(r('src/styles/theme.css'), 'utf8')
const readVar = (name) => {
  // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  const m = themeCss.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})`))
  if (!m) throw new Error(`No encontré --${name} en theme.css`)
  return m[1].toUpperCase()
}
const PRIMARY = readVar('brand-primary')
const COMPLEMENT = readVar('brand-complement')
const WHITE = '#FFFFFF'

// ---------------------------------------------------------------------------
// 2. Utilidades de geometría (transforma paths absolutos M L Q C A Z)
// ---------------------------------------------------------------------------
const deg = (d) => (d * Math.PI) / 180
const fmt = (n) => +n.toFixed(2)

/** Matriz afín [a b c d e f] → (x,y) ↦ (a x + c y + e, b x + d y + f) */
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]
const translate = (x, y) => [1, 0, 0, 1, x, y]
const scale = (s) => [s, 0, 0, s, 0, 0]
const rotate = (a, cx = 0, cy = 0) => {
  const c = Math.cos(deg(a))
  const s = Math.sin(deg(a))
  return mul(translate(cx, cy), mul([c, s, -s, c, 0, 0], translate(-cx, -cy)))
}
const skewX = (a) => [1, 0, Math.tan(deg(a)), 1, 0, 0]
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]

/** Transforma un path con comandos absolutos M L Q C A Z (los arcos deben ser circulares). */
function transformPath(d, m) {
  const scaleFactor = Math.hypot(m[0], m[1])
  const tokens = d.match(/[MLQCAZ]|-?\d*\.?\d+(?:e-?\d+)?/gi)
  let out = ''
  let i = 0
  const num = () => parseFloat(tokens[i++])
  const pt = () => apply(m, num(), num()).map(fmt).join(' ')
  while (i < tokens.length) {
    const cmd = tokens[i++]
    switch (cmd) {
      case 'M': case 'L': out += `${cmd}${pt()}`; break
      case 'Q': out += `Q${pt()} ${pt()}`; break
      case 'C': out += `C${pt()} ${pt()} ${pt()}`; break
      case 'A': {
        const rx = num() * scaleFactor, ry = num() * scaleFactor
        const rot = num(), large = num(), sweep = num()
        out += `A${fmt(rx)} ${fmt(ry)} ${rot} ${large} ${sweep} ${pt()}`
        break
      }
      case 'Z': case 'z': out += 'Z'; break
      default: throw new Error(`Comando no soportado: ${cmd}`)
    }
  }
  return out
}

// ---------------------------------------------------------------------------
// 3. Isotipo (ticket + estrella + curva + destellos), en unidades de diseño
// ---------------------------------------------------------------------------
const TICKET = { w: 180, h: 104, r: 16, notch: 14 }
const TICKET_ANGLE = -14
const ticketMatrix = mul(translate(50, 40), rotate(TICKET_ANGLE, TICKET.w / 2, TICKET.h / 2))

function ticketLocal({ w, h, r, notch: n }) {
  const my = h / 2
  return [
    `M${r} 0`, `L${w - r} 0`, `A${r} ${r} 0 0 1 ${w} ${r}`,
    `L${w} ${my - n}`, `A${n} ${n} 0 0 0 ${w} ${my + n}`,
    `L${w} ${h - r}`, `A${r} ${r} 0 0 1 ${w - r} ${h}`,
    `L${r} ${h}`, `A${r} ${r} 0 0 1 0 ${h - r}`,
    `L0 ${my + n}`, `A${n} ${n} 0 0 0 0 ${my - n}`,
    `L0 ${r}`, `A${r} ${r} 0 0 1 ${r} 0`, 'Z',
  ].join('')
}

function starLocal(cx, cy, outer, inner, tilt = 0) {
  let d = ''
  for (let k = 0; k < 10; k++) {
    const a = deg(-90 + tilt + k * 36)
    const rad = k % 2 === 0 ? outer : inner
    d += `${k === 0 ? 'M' : 'L'}${fmt(cx + rad * Math.cos(a))} ${fmt(cy + rad * Math.sin(a))}`
  }
  return d + 'Z'
}

// Curva del color complementario, tipo media luna: punta fina a la izquierda, extremo grueso redondeado a la derecha.
const swooshLocal = 'M14 128Q104 172 198 104A13 13 0 0 0 184 82Q102 132 14 128Z'

const ICON = {
  ticket: transformPath(ticketLocal(TICKET), ticketMatrix),
  star: transformPath(starLocal(56, 46, 29, 14, 6), ticketMatrix),
  swoosh: transformPath(swooshLocal, ticketMatrix),
  // Destellos: trazos con punta redondeada, en coordenadas globales.
  sparks: ['M30 54L18 38', 'M22 82L2 78', 'M28 108L10 118'],
}
const STAR_STROKE = 6   // redondea las puntas de la estrella
const SPARK_STROKE = 11
const GAP = 5           // separación entre curva y ticket

// ---------------------------------------------------------------------------
// 4. Wordmark: "Entradas" + "YA!" convertidos a trazos
// ---------------------------------------------------------------------------
const fontFile = r('node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff')
const fontBuf = await fs.readFile(fontFile)
const font = opentype.parse(fontBuf.buffer.slice(fontBuf.byteOffset, fontBuf.byteOffset + fontBuf.byteLength))
const capRatio = (font.tables.os2?.sCapHeight || font.unitsPerEm * 0.7) / font.unitsPerEm

/**
 * Coloca los glifos uno a uno (con kerning). Evitamos el motor de sustitución
 * de opentype.js porque no soporta algunas reglas de Bricolage Grotesque.
 */
function glyphPath(text, size, m) {
  const k = size / font.unitsPerEm
  const glyphs = [...text].map((ch) => font.charToGlyph(ch))
  let x = 0
  let d = ''
  glyphs.forEach((g, i) => {
    // Cada glifo se dibuja en el origen y se desplaza con la matriz: opentype.js
    // devuelve NaN para algunos desplazamientos x. toPathData usa M L Q C Z absolutos.
    const glyph = g.getPath(0, 0, size).toPathData(3)
    if (glyph.includes('NaN')) throw new Error(`Glifo inválido: ${g.name}`)
    d += transformPath(glyph, translate(x, 0))
    x += g.advanceWidth * k
    if (glyphs[i + 1]) x += font.getKerningValue(g, glyphs[i + 1]) * k
  })
  return { d: transformPath(d, m), advance: x }
}

// ---------------------------------------------------------------------------
// 5. Medición de cajas (renderiza y busca píxeles opacos)
// ---------------------------------------------------------------------------
async function measure(inner, box = [-100, -100, 1400, 500], res = 4) {
  const [x, y, w, h] = box
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w * res}" height="${h * res}">${inner}</svg>`
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (let py = 0; py < info.height; py++) {
    for (let px = 0; px < info.width; px++) {
      if (data[(py * info.width + px) * 4 + 3] > 8) {
        if (px < minX) minX = px
        if (px > maxX) maxX = px
        if (py < minY) minY = py
        if (py > maxY) maxY = py
      }
    }
  }
  return {
    x: x + minX / res, y: y + minY / res,
    w: (maxX - minX + 1) / res, h: (maxY - minY + 1) / res,
  }
}
const pad = (b, p) => ({ x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p })
const vbStr = (b) => [b.x, b.y, b.w, b.h].map((n) => fmt(n)).join(' ')

// ---------------------------------------------------------------------------
// 6. Composición SVG
// ---------------------------------------------------------------------------
/**
 * variant:
 *  - color:   ticket primario, estrella blanca, acentos complementarios
 *  - inverse: ticket blanco con estrella calada, acentos complementarios (fondos oscuros)
 *  - white:   todo blanco, estrella calada (monocromo)
 */
function iconMarkup({ variant = 'color', sparks = true, id = 'ey', box }) {
  const ticketFill = variant === 'color' ? PRIMARY : WHITE
  const accent = variant === 'white' ? WHITE : COMPLEMENT
  const hollowStar = variant !== 'color'
  const maskBox = `x="${fmt(box.x)}" y="${fmt(box.y)}" width="${fmt(box.w)}" height="${fmt(box.h)}"`
  return [
    `<defs><mask id="${id}-m" maskUnits="userSpaceOnUse" ${maskBox}>`,
    `<rect ${maskBox} fill="#fff"/>`,
    `<path d="${ICON.swoosh}" fill="#000" stroke="#000" stroke-width="${GAP * 2}" stroke-linejoin="round"/>`,
    hollowStar ? `<path d="${ICON.star}" fill="#000" stroke="#000" stroke-width="${STAR_STROKE}" stroke-linejoin="round"/>` : '',
    `</mask></defs>`,
    `<path d="${ICON.ticket}" fill="${ticketFill}" mask="url(#${id}-m)"/>`,
    hollowStar ? '' : `<path d="${ICON.star}" fill="${WHITE}" stroke="${WHITE}" stroke-width="${STAR_STROKE}" stroke-linejoin="round"/>`,
    `<path d="${ICON.swoosh}" fill="${accent}"/>`,
    sparks ? `<path d="${ICON.sparks.join('')}" fill="none" stroke="${accent}" stroke-width="${SPARK_STROKE}" stroke-linecap="round"/>` : '',
  ].join('')
}

// Caja del isotipo (con y sin destellos)
const BIG = { x: -200, y: -200, w: 800, h: 600 }
const iconBox = await measure(iconMarkup({ box: BIG }), [-100, -100, 450, 400])
const markBox = await measure(iconMarkup({ box: BIG, sparks: false }), [-100, -100, 450, 400])

// Wordmark: altura de mayúsculas ≈ 46% del alto del isotipo
const FONT_SIZE = (iconBox.h * 0.46) / capRatio
const YA_SIZE = FONT_SIZE * 1.14
const capH = FONT_SIZE * capRatio
const baseline = iconBox.y + iconBox.h / 2 + capH / 2 + iconBox.h * 0.04
const textX = iconBox.x + iconBox.w + FONT_SIZE * 0.14
const SKEW = -10

const entradas = glyphPath('Entradas', FONT_SIZE, mul(translate(textX, baseline), skewX(SKEW)))
const yaX = textX + entradas.advance + FONT_SIZE * 0.02
const ya = glyphPath('YA!', YA_SIZE, mul(translate(yaX, baseline), skewX(SKEW)))

function wordmarkMarkup(variant) {
  const main = variant === 'color' ? PRIMARY : WHITE
  const accent = variant === 'white' ? WHITE : COMPLEMENT
  return `<path d="${entradas.d}" fill="${main}"/><path d="${ya.d}" fill="${accent}"/>`
}

const fullBox = pad(await measure(iconMarkup({ box: BIG }) + wordmarkMarkup('color'), [-100, -100, 1600, 500]), 4)
const iconOnlyBox = pad(iconBox, 4)

const svgDoc = (box, inner, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbStr(box)}"${extra}>${inner}</svg>\n`

const square = (b, p = 0) => {
  const s = Math.max(b.w, b.h) + p * 2
  return { x: b.x + b.w / 2 - s / 2, y: b.y + b.h / 2 - s / 2, w: s, h: s }
}

const files = {}
const title = (t) => `<title>${t}</title>`

files['src/assets/brand/logo.svg'] = svgDoc(fullBox, title('EntradasYA!') + iconMarkup({ box: fullBox, id: 'logo' }) + wordmarkMarkup('color'), ' role="img"')
files['src/assets/brand/logo-inverse.svg'] = svgDoc(fullBox, title('EntradasYA!') + iconMarkup({ box: fullBox, id: 'logo-inv', variant: 'inverse' }) + wordmarkMarkup('inverse'), ' role="img"')
files['src/assets/brand/logo-white.svg'] = svgDoc(fullBox, title('EntradasYA!') + iconMarkup({ box: fullBox, id: 'logo-w', variant: 'white' }) + wordmarkMarkup('white'), ' role="img"')
files['src/assets/brand/isotipo.svg'] = svgDoc(iconOnlyBox, title('EntradasYA!') + iconMarkup({ box: iconOnlyBox, id: 'iso' }), ' role="img"')
files['src/assets/brand/isotipo-inverse.svg'] = svgDoc(iconOnlyBox, title('EntradasYA!') + iconMarkup({ box: iconOnlyBox, id: 'iso-inv', variant: 'inverse' }), ' role="img"')

// Favicon SVG: sin destellos (no se leen a 16px), y en modo oscuro el ticket pasa a blanco.
const favBox = square(markBox, 4)
const favInner = iconMarkup({ box: favBox, id: 'fav', sparks: false })
  .replace(`fill="${PRIMARY}" mask`, `class="t" fill="${PRIMARY}" mask`)
  .replace(`<path d="${ICON.star}" fill="${WHITE}"`, `<path class="s" d="${ICON.star}" fill="${WHITE}"`)
const favStyle = `<style>@media (prefers-color-scheme: dark){.t{fill:${WHITE}}.s{fill:${PRIMARY};stroke:${PRIMARY}}}</style>`
files['public/favicon.svg'] = svgDoc(favBox, favStyle + favInner)

// ---------------------------------------------------------------------------
// 7. PNG / ICO
// ---------------------------------------------------------------------------
async function png(svg, w, h = w) {
  return sharp(Buffer.from(svg), { density: 300 }).resize(w, h, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
}

/** Ícono cuadrado: fondo primario, isotipo invertido ocupando `ratio` del lado. */
function appIconSvg(size, ratio, radius = 0) {
  const s = Math.max(iconBox.w, iconBox.h) / ratio
  const box = { x: iconBox.x + iconBox.w / 2 - s / 2, y: iconBox.y + iconBox.h / 2 - s / 2, w: s, h: s }
  const rr = radius * s
  const bg = `<rect x="${fmt(box.x)}" y="${fmt(box.y)}" width="${fmt(s)}" height="${fmt(s)}" rx="${fmt(rr)}" fill="${PRIMARY}"/>`
  return svgDoc(box, bg + iconMarkup({ box, id: 'app', variant: 'inverse' }), ` width="${size}" height="${size}"`)
}

const binaries = {}
binaries['public/apple-touch-icon.png'] = await png(appIconSvg(180, 0.72), 180)
binaries['public/icon-192.png'] = await png(appIconSvg(192, 0.72, 0.22), 192)
binaries['public/icon-512.png'] = await png(appIconSvg(512, 0.72, 0.22), 512)
binaries['public/icon-maskable-512.png'] = await png(appIconSvg(512, 0.56), 512)

// favicon.ico (16, 32, 48) a partir de la versión clara
const favLight = svgDoc(favBox, iconMarkup({ box: favBox, id: 'ico', sparks: false }))
binaries['public/favicon.ico'] = await pngToIco(await Promise.all([16, 32, 48].map((s) => png(favLight, s))))

// Imagen para compartir (Open Graph) 1200×630
{
  const W = 1200, H = 630
  const logoW = 720
  const k = logoW / fullBox.w
  const logoH = fullBox.h * k
  const inner = iconMarkup({ box: fullBox, id: 'og', variant: 'inverse' }) + wordmarkMarkup('inverse')
  const logo = `<svg x="${(W - logoW) / 2}" y="${(H - logoH) / 2}" width="${logoW}" height="${fmt(logoH)}" viewBox="${vbStr(fullBox)}">${inner}</svg>`
  const og = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${PRIMARY}"/>${logo}</svg>`
  binaries['public/og-image.png'] = await sharp(Buffer.from(og)).png().toBuffer()
}

// Manifest
files['public/site.webmanifest'] = JSON.stringify({
  name: 'EntradasYA!',
  short_name: 'EntradasYA!',
  lang: 'es',
  start_url: '/',
  display: 'standalone',
  background_color: WHITE,
  theme_color: PRIMARY,
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n'

// ---------------------------------------------------------------------------
// 8. Geometría para el componente React <Logo />
// ---------------------------------------------------------------------------
files['src/components/brand/logo-paths.ts'] = `// Archivo generado por \`npm run brand\` (scripts/generate-brand.mjs). No editar a mano.
export const LOGO = {
  viewBox: { full: '${vbStr(fullBox)}', icon: '${vbStr(iconOnlyBox)}' },
  box: { full: ${JSON.stringify(Object.fromEntries(Object.entries(fullBox).map(([k, v]) => [k, fmt(v)])))}, icon: ${JSON.stringify(Object.fromEntries(Object.entries(iconOnlyBox).map(([k, v]) => [k, fmt(v)])))} },
  ticket: '${ICON.ticket}',
  star: '${ICON.star}',
  swoosh: '${ICON.swoosh}',
  sparks: '${ICON.sparks.join('')}',
  entradas: '${entradas.d}',
  ya: '${ya.d}',
  starStroke: ${STAR_STROKE},
  sparkStroke: ${SPARK_STROKE},
  gap: ${GAP},
} as const
`

// ---------------------------------------------------------------------------
// 9. Escritura
// ---------------------------------------------------------------------------
for (const [file, content] of Object.entries({ ...files, ...binaries })) {
  await fs.mkdir(path.dirname(r(file)), { recursive: true })
  await fs.writeFile(r(file), content)
  console.log('✓', file)
}
console.log(`\nColores: primario ${PRIMARY} · complementario ${COMPLEMENT}`)
