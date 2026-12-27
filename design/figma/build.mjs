/**
 * Captures every screen from the built app and writes code.js (the Figma plugin)
 * and svg/ (a fallback that can be dragged into Figma).
 * Run with: npm run design:figma
 */
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { walk } from './src/walk.js'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '../..')
/** Fixed clock, so rebuilding gives the same design. */
const NOW = '2026-12-27T14:30:00Z'
const PORT = 47100
const address = (n) => `http://localhost:${PORT + n}`

const COLORS = {
  'Brand / Board blue': '#2f5f98', 'Brand / Deep blue': '#264d7c', 'Brand / Sign yellow': '#ffc933',
  'Text / Ink': '#1e2b3f', 'Text / Muted': '#5a677c',
  'Surface / White': '#ffffff', 'Surface / Ground': '#f7f9fc', 'Surface / Wash': '#eef3f9', 'Surface / Sky': '#e4edf7',
  'Border / Line': '#dfe6ef', 'Border / Control': '#7f8fab',
  'Freshness / Recent': '#1c7a45', 'Freshness / Aging': '#b26a00', 'Freshness / Stale': '#6b7588',
  'Feedback / Error': '#b3261e', 'Feedback / Error wash': '#fdeeec',
  'Commodity / Tomatoes': '#c8321f', 'Commodity / Onions': '#7a3b8f', 'Commodity / Pepper': '#c2610c',
}

const choose = (page, text) => page.locator('form label').filter({ hasText: text }).click()
async function fillForm(page) {
  for (const text of [/^Tomatoes$/, /^olonka$/, /^Retail/]) await choose(page, text)
  await page.locator('#marketId').selectOption('makola')
  await page.locator('#price').fill('48')
  await page.locator('#notes').fill('Heaped olonka, firm.')
  await page.getByText('Use current time').click()
}
const submit = (page) => page.locator('form button[type=submit]').click()

const SCREENS = [
  { key: 'home', title: 'Prices', url: '/' },
  { key: 'wholesale', title: 'Prices, wholesale', url: '/?type=wholesale' },
  { key: 'compare', title: 'Compare', url: '/compare?commodity=onions' },
  { key: 'map', title: 'Map', url: '/map', map: true },
  { key: 'market', title: 'Map, one market', url: '/map?market=kumasi-central', map: true },
  { key: 'trends', title: 'Trends', url: '/commodities/tomatoes?days=90' },
  { key: 'report', title: 'Report a price', url: '/report' },
  { key: 'confirmation', title: 'Report added', url: '/report', act: async (p) => { await fillForm(p); await submit(p); await p.getByText('Price report added').waitFor() } },
  { key: 'guide', title: 'Guide', url: '/guide' },
  { key: 'errors', title: 'State, form errors', url: '/report', act: submit, state: true },
  {
    key: 'duplicate', title: 'State, duplicate warning', url: '/report', state: true,
    act: async (p) => {
      await fillForm(p); await submit(p)
      await p.getByText('Report another price').click()
      await fillForm(p); await submit(p)
      await p.getByText('This price is already reported').waitFor()
    },
  },
  {
    key: 'tooltip', title: 'State, chart detail', url: '/commodities/tomatoes?days=90', state: true,
    act: async (p) => { await p.getByRole('slider').focus(); for (let i = 0; i < 12; i++) await p.keyboard.press('ArrowLeft') },
  },
  { key: 'unranked', title: 'State, too few prices to rank', url: '/compare?commodity=pepper&basis=kg-retail', state: true },
  { key: 'loading', title: 'State, loading', url: '/', loading: true, state: true },
  { key: 'empty', title: 'State, no reports', url: '/?mock=empty', state: true },
  { key: 'failed', title: 'State, load failed', url: '/?mock=error', state: true },
  { key: 'missing', title: 'State, page not found', url: '/missing', state: true },
]
const DEVICES = [
  { device: 'Phone', w: 390, h: 844, states: true },
  { device: 'Tablet', w: 820, h: 1180, states: false },
  { device: 'Desktop', w: 1280, h: 900, states: true },
]

/** Pictures used by the design, by name. Figma accepts PNG and JPEG, but not WebP. */
const images = {}

async function readPhotos(browser, base) {
  const page = await browser.newPage()
  await page.goto(base)
  await page.locator('main img').first().waitFor()
  const found = await page.evaluate(async () => {
    const out = {}
    for (const img of document.querySelectorAll('main img')) {
      const name = img.src.match(/(tomatoes|onions|pepper)/)[1]
      await img.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: 192, height: 192 })
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, 192, 192)
      out[name] = canvas.toDataURL('image/png').split(',')[1]
    }
    return out
  })
  if (Object.keys(found).length !== 3) throw new Error('Expected three produce photos')
  Object.assign(images, found)
  await page.close()
}

/** Photographs the map without its pins and buttons, which are captured as editable layers. */
async function readMap(page, name) {
  // Tiles fade in by the clock, which is stopped here, so show them at once.
  await page.addStyleTag({ content: '.leaflet-tile { opacity: 1 !important }' })
  await page.waitForFunction(() => {
    const tiles = [...document.querySelectorAll('.leaflet-tile')]
    return tiles.length > 0 && tiles.every((t) => t.complete && t.naturalWidth > 0)
  }, null, { timeout: 15000 })
  const hide = await page.addStyleTag({ content: '.leaflet-marker-pane, .leaflet-control-container { visibility: hidden }' })
  images[name] = (await page.locator('.leaflet-container').screenshot({ type: 'jpeg', quality: 82 })).toString('base64')
  await hide.evaluate((el) => el.remove())
}

async function captureDevice(browser, { device, w, h, states }, shotsDir) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
  const out = []
  for (const s of SCREENS.filter((s) => states || !s.state)) {
    const page = await context.newPage()
    await page.clock.setFixedTime(NOW)
    // Leaving the request unanswered keeps the loading state on screen.
    if (s.loading) await page.route('**/api/**', () => {})
    await page.goto(address(DEVICES.findIndex((d) => d.device === device) * SCREENS.length + SCREENS.indexOf(s)) + s.url)
    if (!s.loading) await page.getByText('Loading price reports').waitFor({ state: 'detached' })
    await page.evaluate(() => document.fonts.ready)
    if (s.act) await s.act(page)
    // The map is sized by the window, so fix its height before the window grows.
    if (s.map) await page.locator('.leaflet-container').evaluate((el) => { el.style.height = el.style.minHeight = `${el.offsetHeight}px` })
    // Grow the window to the page height, so fixed bars land at the true bottom.
    for (let i = 0; i < 2; i++) {
      const full = await page.evaluate(() => document.getElementById('root').firstElementChild.scrollHeight)
      await page.setViewportSize({ width: w, height: Math.max(h, full) })
    }
    // A resting pointer would be captured as a hover state.
    await page.mouse.move(0, 0)
    await page.evaluate(() => { scrollTo(0, 0) })
    await page.waitForTimeout(150)
    const mapImage = `map-${device}-${s.key}`.toLowerCase()
    if (s.map) await readMap(page, mapImage)
    out.push({ key: s.key, title: s.title, device, ...(await page.evaluate(walk, { palette: Object.values(COLORS), mapImage })) })
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `${device}-${s.key}.png`) })
    await page.close()
  }
  await context.close()
  return out
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const paint = (attr, hex) => (hex ? `${attr}="${hex.slice(0, 7)}"${hex.length > 7 ? ` ${attr}-opacity="${(parseInt(hex.slice(7), 16) / 255).toFixed(2)}"` : ''}` : `${attr}="none"`)

const mime = (name) => (name.startsWith('map-') ? 'image/jpeg' : 'image/png')

function toSvg(layer) {
  const open = `<g transform="translate(${layer.x} ${layer.y})"${layer.o === undefined ? '' : ` opacity="${layer.o}"`}>`
  if (layer.k === 's') return `${open}${layer.svg}</g>`
  if (layer.k === 'i') return `${open}<rect width="${layer.w}" height="${layer.h}" fill="url(#use-${layer.img})"/></g>`
  if (layer.k === 't') {
    const spans = layer.lines.map(
      (l) => `<text x="${l.x}" y="${(l.cy + l.s * 0.334).toFixed(2)}" font-family="Figtree, sans-serif" font-size="${l.s}" font-weight="${Math.min(700, l.w)}"${l.ls ? ` letter-spacing="${((l.ls / 100) * l.s).toFixed(2)}"` : ''} ${paint('fill', l.c)}${l.u ? ' text-decoration="underline"' : ''} xml:space="preserve">${esc(l.t)}</text>`,
    )
    return `${open}${spans.join('')}</g>`
  }
  const { w, h, r, sw, stroke } = layer
  const even = sw && sw.every((v) => v === sw[0])
  const radius = r ? Math.min(Math.max(...r), h / 2) : 0
  let box = ''
  if (layer.fill || layer.grad || (stroke && even)) {
    const d = stroke && even ? sw[0] / 2 : 0
    box = `<rect x="${d}" y="${d}" width="${Math.max(0, w - 2 * d)}" height="${Math.max(0, h - 2 * d)}" rx="${radius}" ${layer.grad ? 'fill="url(#sky)"' : paint('fill', layer.fill)}${d ? ` ${paint('stroke', stroke)} stroke-width="${sw[0]}"${layer.dash ? ' stroke-dasharray="3 2"' : ''}` : ''}/>`
  }
  let edges = ''
  if (stroke && !even) {
    const [t, right, b, l] = sw
    const edge = (x, y, ew, eh) => (ew && eh ? `<rect x="${x}" y="${y}" width="${ew}" height="${eh}" ${paint('fill', stroke)}/>` : '')
    edges = edge(0, 0, w, t) + edge(w - right, 0, right, h) + edge(0, h - b, w, b) + edge(0, 0, l, h)
  }
  return `${open}${box}${layer.kids.map(toSvg).join('')}${edges}</g>`
}

/** Pictures and the header fade, written once per file. This is the form Figma itself exports. */
function svgDefs(kids) {
  const used = new Set()
  let grad = null
  const look = (l) => { if (l.k === 'i') used.add(l.img); if (l.grad) grad = l.grad; (l.kids ?? []).forEach(look) }
  kids.forEach(look)
  const fade = grad ? `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${grad[0]}"/><stop offset="1" stop-color="${grad[1]}"/></linearGradient>` : ''
  const pictures = [...used].map((n) => `<pattern id="use-${n}" patternContentUnits="objectBoundingBox" width="1" height="1"><image width="1" height="1" preserveAspectRatio="none" xlink:href="data:${mime(n)};base64,${images[n]}"/></pattern>`)
  return `<defs>${fade}${pictures.join('')}</defs>`
}

const shotsDir = process.argv[2]
// Every screen gets its own backend with an in-memory database, so a price submitted on one never shows on another
// or in your saved reports. The clock is fixed there too, so sample prices have the same dates each time.
const serve = `
  const Real = Date
  globalThis.Date = class extends Real {
    constructor(...a) { super(...(a.length ? a : ['${NOW}'])) }
    static now() { return Real.parse('${NOW}') }
  }
  import('./dist-server/app.js').then(({ createApp }) => {
    for (let i = 0; i < ${DEVICES.length * SCREENS.length}; i++) createApp({ database: ':memory:', site: 'dist' }).listen(${PORT} + i, 'localhost')
  })`
const server = spawn(process.execPath, ['-e', serve], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] })
while (!(await fetch(address(DEVICES.length * SCREENS.length - 1)).catch(() => null))) {
  if (server.exitCode !== null) throw new Error('The backend did not start')
  await new Promise((r) => setTimeout(r, 100))
}
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await readPhotos(browser, address(0))
  const perDevice = await Promise.all(DEVICES.map((d) => captureDevice(browser, d, shotsDir)))
  const screens = perDevice.flat()

  const svgDir = join(here, 'svg')
  rmSync(svgDir, { recursive: true, force: true })
  mkdirSync(svgDir)
  for (const s of screens) {
    const name = `${s.device}-${s.title}`.toLowerCase().replace(/[^a-z]+/g, '-')
    writeFileSync(join(svgDir, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}">${svgDefs(s.kids)}<rect width="100%" height="100%" fill="#f7f9fc"/>${s.kids.map(toSvg).join('')}</svg>`)
  }

  execFileSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', here], { stdio: 'inherit' })
  const plugin = readFileSync(join(root, 'node_modules/.tmp/figma/plugin.js'), 'utf8')
  // The plugin does not need the per-line positions that only the SVG export uses.
  const data = JSON.stringify({ colors: COLORS, images, screens }, (key, value) => (key === 'lines' ? undefined : value))
  writeFileSync(join(here, 'code.js'), `// Generated by build.mjs. Do not edit.\nconst DATA = ${data};\n${plugin}`)
  console.log(`${screens.length} screens captured`)
} finally {
  await browser.close()
  server.kill()
}
