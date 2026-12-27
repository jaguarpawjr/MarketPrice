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

const COLORS = {
  'Brand / Board blue': '#123f8c', 'Brand / Deep blue': '#0c2e69', 'Brand / Soft blue': '#c9d7f1', 'Brand / Sign yellow': '#ffc933',
  'Text / Ink': '#14213a', 'Text / Muted': '#53607a',
  'Surface / White': '#ffffff', 'Surface / Ground': '#f2f5fa', 'Surface / Wash': '#e5ecf8',
  'Border / Line': '#d3dae6', 'Border / Control': '#8390a8',
  'Freshness / Recent': '#1c7a45', 'Freshness / Aging': '#b26a00', 'Freshness / Stale': '#6b7588',
  'Feedback / Error': '#b3261e', 'Feedback / Error wash': '#fdeeec',
  'Commodity / Tomatoes': '#c8321f', 'Commodity / Onions': '#7a3b8f', 'Commodity / Pepper': '#3f7d20',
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

async function captureDevice(browser, base, { device, w, h, states }, shotsDir) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
  const out = []
  for (const s of SCREENS.filter((s) => states || !s.state)) {
    const page = await context.newPage()
    await page.clock.setFixedTime(NOW)
    // Holding back the timers keeps the loading state on screen.
    if (s.loading) await page.addInitScript(() => { const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => (ms === 350 ? 0 : real(f, ms, ...a)) })
    await page.goto(base + s.url)
    if (!s.loading) await page.getByText('Loading price reports').waitFor({ state: 'detached' })
    await page.evaluate(() => document.fonts.ready)
    if (s.act) await s.act(page)
    // Grow the window to the page height, so fixed bars land at the true bottom.
    for (let i = 0; i < 2; i++) {
      const full = await page.evaluate(() => document.getElementById('root').firstElementChild.scrollHeight)
      await page.setViewportSize({ width: w, height: Math.max(h, full) })
    }
    // A resting pointer would be captured as a hover state.
    await page.mouse.move(0, 0)
    await page.evaluate(() => { scrollTo(0, 0) })
    await page.waitForTimeout(150)
    out.push({ key: s.key, title: s.title, device, ...(await page.evaluate(walk)) })
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `${device}-${s.key}.png`) })
    await page.close()
  }
  await context.close()
  return out
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const paint = (attr, hex) => (hex ? `${attr}="${hex.slice(0, 7)}"${hex.length > 7 ? ` ${attr}-opacity="${(parseInt(hex.slice(7), 16) / 255).toFixed(2)}"` : ''}` : `${attr}="none"`)

function toSvg(layer) {
  const open = `<g transform="translate(${layer.x} ${layer.y})"${layer.o === undefined ? '' : ` opacity="${layer.o}"`}>`
  if (layer.k === 's') return `${open}${layer.svg}</g>`
  if (layer.k === 't') {
    const spans = layer.lines.map(
      (l) => `<text x="${l.x}" y="${(l.cy + l.s * 0.334).toFixed(2)}" font-family="${l.cond ? 'Archivo Narrow, Archivo' : 'Archivo'}, sans-serif" font-size="${l.s}" font-weight="${Math.min(700, l.w)}" ${paint('fill', l.c)}${l.u ? ' text-decoration="underline"' : ''} xml:space="preserve">${esc(l.t)}</text>`,
    )
    return `${open}${spans.join('')}</g>`
  }
  const { w, h, r, sw, stroke } = layer
  const even = sw && sw.every((v) => v === sw[0])
  const radius = r ? Math.min(Math.max(...r), h / 2) : 0
  let box = ''
  if (layer.fill || (stroke && even)) {
    const d = stroke && even ? sw[0] / 2 : 0
    box = `<rect x="${d}" y="${d}" width="${Math.max(0, w - 2 * d)}" height="${Math.max(0, h - 2 * d)}" rx="${radius}" ${paint('fill', layer.fill)}${d ? ` ${paint('stroke', stroke)} stroke-width="${sw[0]}"${layer.dash ? ' stroke-dasharray="3 2"' : ''}` : ''}/>`
  }
  let edges = ''
  if (stroke && !even) {
    const [t, right, b, l] = sw
    const edge = (x, y, ew, eh) => (ew && eh ? `<rect x="${x}" y="${y}" width="${ew}" height="${eh}" ${paint('fill', stroke)}/>` : '')
    edges = edge(0, 0, w, t) + edge(w - right, 0, right, h) + edge(0, h - b, w, b) + edge(0, 0, l, h)
  }
  return `${open}${box}${layer.kids.map(toSvg).join('')}${edges}</g>`
}

const shotsDir = process.argv[2]
// An in-memory database, so capturing screens never writes to your saved reports.
const server = spawn(process.execPath, ['dist-server/index.js'], { cwd: root, stdio: 'ignore', env: { ...process.env, PORT: '4188', MARKETPRICE_DB: ':memory:' } })
while (!(await fetch('http://localhost:4188/').catch(() => null))) await new Promise((r) => setTimeout(r, 100))
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const perDevice = await Promise.all(DEVICES.map((d) => captureDevice(browser, 'http://localhost:4188', d, shotsDir)))
  const screens = perDevice.flat()

  const svgDir = join(here, 'svg')
  rmSync(svgDir, { recursive: true, force: true })
  mkdirSync(svgDir)
  for (const s of screens) {
    const name = `${s.device}-${s.title}`.toLowerCase().replace(/[^a-z]+/g, '-')
    writeFileSync(join(svgDir, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}"><rect width="100%" height="100%" fill="#f2f5fa"/>${s.kids.map(toSvg).join('')}</svg>`)
  }

  execFileSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', here], { stdio: 'inherit' })
  const plugin = readFileSync(join(root, 'node_modules/.tmp/figma/plugin.js'), 'utf8')
  // The plugin does not need the per-line positions that only the SVG export uses.
  const data = JSON.stringify({ colors: COLORS, screens }, (key, value) => (key === 'lines' ? undefined : value))
  writeFileSync(join(here, 'code.js'), `// Generated by build.mjs. Do not edit.\nconst DATA = ${data};\n${plugin}`)
  console.log(`${screens.length} screens captured`)
} finally {
  await browser.close()
  server.kill()
}
