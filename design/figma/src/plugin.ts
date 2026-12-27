/** Builds the MarketPrice design file from layers captured from the running app (DATA is added by build.mjs). */

interface Run { t: string; s: number; w: number; c: string; cond?: boolean; u?: boolean }
interface Base { n: string; x: number; y: number; w: number; h: number; o?: number }
interface FrameLayer extends Base {
  k: 'f'; kids: Layer[]; fill?: string; stroke?: string; sw?: number[]; dash?: boolean; r?: number[]; shadow?: boolean; clip?: boolean; comp?: string
}
interface TextLayer extends Base { k: 't'; lh: number; align: 'LEFT' | 'CENTER' | 'RIGHT'; multi: boolean; runs: Run[] }
interface SvgLayer extends Base { k: 's'; svg: string; comp?: string }
type Layer = FrameLayer | TextLayer | SvgLayer
interface Screen { key: string; title: string; device: string; w: number; h: number; kids: Layer[]; links: { to: string; x: number; y: number; w: number; h: number }[] }
declare const DATA: { colors: Record<string, string>; screens: Screen[] }

const GROUND = '#f2f5fa'
const INK = '#14213a'
const MUTED = '#53607a'

// ---------- Styles ----------

const paintStyles = new Map<string, PaintStyle>()
const textStyles = new Map<string, TextStyle>()

function solid(hex: string): SolidPaint {
  const part = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255
  return { type: 'SOLID', color: { r: part(1), g: part(3), b: part(5) }, opacity: hex.length > 7 ? part(7) : 1 }
}

function createPaintStyles() {
  for (const [name, hex] of Object.entries(DATA.colors)) {
    const style = figma.createPaintStyle()
    style.name = name
    style.paints = [solid(hex)]
    paintStyles.set(hex, style)
  }
}

async function setFill(node: FrameNode | ComponentNode | TextNode, hex: string) {
  const style = paintStyles.get(hex)
  if (style) await node.setFillStyleIdAsync(style.id)
  else node.fills = [solid(hex)]
}

async function setStroke(node: FrameNode | ComponentNode, hex: string) {
  const style = paintStyles.get(hex)
  if (style) await node.setStrokeStyleIdAsync(style.id)
  else node.strokes = [solid(hex)]
}

// ---------- Fonts ----------

const WEIGHTS: Record<number, string> = { 400: 'Regular', 600: 'SemiBold', 700: 'Bold' }
const fonts = new Map<string, FontName>()
let usedFallback = false

async function loadFonts() {
  const available = (await figma.listAvailableFontsAsync()).map((f) => f.fontName)
  const same = (a: string, b: string) => a.replace(/[\s-]/g, '').toLowerCase() === b.replace(/[\s-]/g, '').toLowerCase()
  const find = (options: [string, string][]) => {
    for (const [family, style] of options) {
      const hit = available.find((f) => same(f.family, family) && same(f.style, style))
      if (hit) return hit
    }
    return undefined
  }
  for (const weight of [400, 600, 700]) {
    const name = WEIGHTS[weight]
    const normal = find([['Archivo', name]])
    const condensed = find([
      ['Archivo', `Condensed ${name}`], ['Archivo Condensed', name],
      ['Archivo', `SemiCondensed ${name}`], ['Archivo SemiCondensed', name], ['Archivo Narrow', name],
    ])
    if (!normal || !condensed) usedFallback = true
    const last = find([['Inter', name], ['Inter', `${name.replace('B', ' B').trim()}`], ['Inter', 'Regular']]) || { family: 'Inter', style: 'Regular' }
    fonts.set(`n${weight}`, normal || last)
    fonts.set(`c${weight}`, condensed || normal || last)
  }
  // New text layers start in Inter, so it must be loaded as well.
  fonts.set('default', { family: 'Inter', style: 'Regular' })
  const unique = new Map([...fonts.values()].map((f) => [`${f.family}/${f.style}`, f]))
  await Promise.all([...unique.values()].map((f) => figma.loadFontAsync(f)))
}

const bucket = (w: number) => (w >= 700 ? 700 : w >= 600 ? 600 : 400)
const fontFor = (run: Pick<Run, 'w' | 'cond'>) => fonts.get(`${run.cond ? 'c' : 'n'}${bucket(run.w)}`)!

function textStyleFor(run: Run, lh: number): TextStyle {
  const key = `${run.cond ? 'Display' : 'Text'} / ${Math.round(run.s)} on ${Math.round(lh)} / ${WEIGHTS[bucket(run.w)]}`
  let style = textStyles.get(key)
  if (!style) {
    style = figma.createTextStyle()
    style.name = key
    style.fontName = fontFor(run)
    style.fontSize = run.s
    style.lineHeight = { unit: 'PIXELS', value: lh }
    textStyles.set(key, style)
  }
  return style
}

// ---------- Layers ----------

type Parent = FrameNode | ComponentNode
const components = new Map<string, ComponentNode>()

async function buildText(layer: TextLayer, parent: Parent) {
  const node = figma.createText()
  parent.appendChild(node)
  const main = layer.runs.reduce((a, b) => (b.t.length > a.t.length ? b : a))
  await node.setTextStyleIdAsync(textStyleFor(main, layer.lh).id)
  node.characters = layer.runs.map((r) => r.t).join('')
  await setFill(node, main.c)
  let at = 0
  for (const run of layer.runs) {
    const end = at + run.t.length
    if (run !== main) {
      if (run.w !== main.w || run.cond !== main.cond) node.setRangeFontName(at, end, fontFor(run))
      if (run.s !== main.s) node.setRangeFontSize(at, end, run.s)
      if (run.c !== main.c) {
        const style = paintStyles.get(run.c)
        if (style) await node.setRangeFillStyleIdAsync(at, end, style.id)
        else node.setRangeFills(at, end, [solid(run.c)])
      }
    }
    if (run.u) node.setRangeTextDecoration(at, end, 'UNDERLINE')
    at = end
  }
  node.name = layer.n || 'Text'
  node.textAlignHorizontal = layer.align
  if (layer.o !== undefined) node.opacity = layer.o
  if (layer.multi) {
    node.textAutoResize = 'HEIGHT'
    node.resize(layer.w + 2, node.height)
    node.x = layer.align === 'RIGHT' ? layer.x - 2 : layer.x
  } else {
    // Font versions differ slightly in width, so keep the edge the text is aligned to.
    node.textAutoResize = 'WIDTH_AND_HEIGHT'
    const spare = layer.w - node.width
    node.x = layer.x + (layer.align === 'RIGHT' ? spare : layer.align === 'CENTER' ? spare / 2 : 0)
  }
  node.y = layer.y
}

function buildSvg(layer: SvgLayer): FrameNode {
  const node = figma.createNodeFromSvg(layer.svg)
  node.name = layer.n
  return node
}

async function fillFrame(node: Parent, layer: FrameLayer) {
  node.name = layer.n
  node.resize(Math.max(layer.w, 0.01), Math.max(layer.h, 0.01))
  if (layer.fill) await setFill(node, layer.fill)
  else node.fills = []
  if (layer.stroke && layer.sw) {
    await setStroke(node, layer.stroke)
    node.strokeAlign = 'INSIDE'
    node.strokeTopWeight = layer.sw[0]
    node.strokeRightWeight = layer.sw[1]
    node.strokeBottomWeight = layer.sw[2]
    node.strokeLeftWeight = layer.sw[3]
    if (layer.dash) node.dashPattern = [3, 2]
  }
  if (layer.r) {
    node.topLeftRadius = layer.r[0]
    node.topRightRadius = layer.r[1]
    node.bottomRightRadius = layer.r[2]
    node.bottomLeftRadius = layer.r[3]
  }
  if (layer.shadow) {
    node.effects = [{ type: 'DROP_SHADOW', color: { r: 0.08, g: 0.13, b: 0.23, a: 0.16 }, offset: { x: 0, y: 6 }, radius: 14, spread: 0, visible: true, blendMode: 'NORMAL' }]
  }
  node.clipsContent = !!layer.clip
  for (const kid of layer.kids) await build(kid, node)
}

/** Same name and same drawing means the same component. */
function componentKey(layer: FrameLayer | SvgLayer): string {
  const shape = (l: Layer): unknown =>
    l.k === 't' ? [Math.round(l.x), Math.round(l.y), l.runs] : l.k === 's' ? [Math.round(l.x), Math.round(l.w), l.svg.length]
      : [Math.round(l.x), Math.round(l.y), Math.round(l.w), Math.round(l.h), l.fill, l.stroke, l.kids.map(shape)]
  const root = layer.k === 'f' ? [Math.round(layer.w), Math.round(layer.h), layer.fill, layer.stroke, layer.kids.map(shape)] : [Math.round(layer.w)]
  return `${layer.comp}|${JSON.stringify(root)}`
}

/** Buttons and one-line tags hug their label, so editing the text resizes them. */
function addAutoLayout(node: ComponentNode, layer: FrameLayer) {
  if (!/^(Button|Status tag|Rank tag)/.test(layer.comp || '') || node.children.length === 0) return
  const first = layer.kids[0]
  const last = layer.kids[layer.kids.length - 1]
  node.layoutMode = 'HORIZONTAL'
  node.primaryAxisAlignItems = 'CENTER'
  node.counterAxisAlignItems = 'CENTER'
  node.itemSpacing = layer.kids.length > 1 ? Math.max(0, layer.kids[1].x - first.x - first.w) : 0
  node.paddingLeft = Math.max(0, first.x)
  node.paddingRight = Math.max(0, layer.w - last.x - last.w)
  // Turning on auto layout shrinks the frame, so fix both axes and restore its size first.
  node.primaryAxisSizingMode = 'FIXED'
  node.counterAxisSizingMode = 'FIXED'
  node.resize(layer.w, layer.h)
  // Wide phone buttons keep their full width; the rest follow their label.
  if (node.paddingLeft <= 40) {
    node.primaryAxisSizingMode = 'AUTO'
    // Figma can set the label slightly wider than the browser, so take the difference out of the padding.
    const extra = (node.width - layer.w) / 2
    node.paddingLeft = Math.max(0, node.paddingLeft - extra)
    node.paddingRight = Math.max(0, node.paddingRight - extra)
  }
}

async function componentFor(layer: FrameLayer | SvgLayer): Promise<ComponentNode> {
  const key = componentKey(layer)
  const existing = components.get(key)
  if (existing) return existing
  const node = figma.createComponent()
  if (layer.k === 's') {
    node.resize(layer.w, layer.h)
    node.fills = []
    const art = buildSvg(layer)
    node.appendChild(art)
    art.x = 0
    art.y = 0
  } else {
    await fillFrame(node, Object.assign({}, layer, { o: undefined }))
    addAutoLayout(node, layer)
  }
  // The same control can exist at several widths, such as full-width buttons on phones.
  const taken = [...components.values()].some((c) => c.name === layer.comp)
  node.name = taken ? `${layer.comp} / ${Math.round(layer.w)} wide` : layer.comp!
  components.set(key, node)
  return node
}

async function build(layer: Layer, parent: Parent) {
  if (layer.k === 't') return buildText(layer, parent)
  let node: SceneNode & LayoutMixin & MinimalBlendMixin
  if (layer.comp) {
    node = (await componentFor(layer as FrameLayer | SvgLayer)).createInstance()
    parent.appendChild(node)
  } else if (layer.k === 's') {
    node = buildSvg(layer)
    parent.appendChild(node)
  } else {
    const frame = figma.createFrame()
    parent.appendChild(frame)
    await fillFrame(frame, layer)
    node = frame
  }
  node.x = layer.x
  node.y = layer.y
  if (layer.o !== undefined) node.opacity = layer.o
}

// ---------- Pages ----------

async function label(parent: Parent | PageNode, text: string, x: number, y: number, size: number, opts: { bold?: boolean; color?: string; width?: number; cond?: boolean } = {}) {
  const node = figma.createText()
  parent.appendChild(node)
  node.fontName = fontFor({ w: opts.bold ? 700 : 400, cond: opts.cond })
  node.fontSize = size
  node.characters = text
  await setFill(node, opts.color || INK)
  if (opts.width) {
    node.textAutoResize = 'HEIGHT'
    node.resize(opts.width, node.height)
  }
  node.x = x
  node.y = y
  return node
}

async function buildDesignSystem(page: PageNode) {
  const WIDTH = 1440
  const board = figma.createFrame()
  page.appendChild(board)
  board.name = 'Design system'
  await setFill(board, '#ffffff')
  board.resize(WIDTH, 1000)

  const band = figma.createFrame()
  board.appendChild(band)
  band.name = 'Cover'
  band.resize(WIDTH, 240)
  await setFill(band, '#123f8c')
  await label(band, 'MarketPrice', 64, 64, 64, { bold: true, cond: true, color: '#ffffff' })
  await label(band, 'Design system. Trader-reported prices for five markets in Ghana. All prices shown are sample data.', 64, 152, 18, { color: '#ffffff' })

  let y = 300
  const heading = async (text: string) => {
    await label(board, text, 64, y, 32, { bold: true, cond: true })
    y += 60
  }

  await heading('Color')
  let x = 64
  for (const [name, hex] of Object.entries(DATA.colors)) {
    if (x + 176 > WIDTH - 48) { x = 64; y += 160 }
    const chip = figma.createFrame()
    board.appendChild(chip)
    chip.name = name
    chip.resize(160, 80)
    chip.x = x
    chip.y = y
    chip.cornerRadius = 8
    await setFill(chip, hex)
    await setStroke(chip, '#d3dae6')
    await label(board, name, x, y + 90, 14, { bold: true, width: 160 })
    await label(board, hex.toUpperCase(), x, y + 110, 13, { color: MUTED })
    x += 176
  }
  y += 190

  await heading('Type')
  const ordered = [...textStyles.entries()].sort((a, b) => b[1].fontSize - a[1].fontSize || a[0].localeCompare(b[0]))
  for (const [name, style] of ordered) {
    const sample = figma.createText()
    board.appendChild(sample)
    await sample.setTextStyleIdAsync(style.id)
    sample.characters = 'Tomatoes GH₵ 150.00'
    await setFill(sample, INK)
    sample.x = 400
    sample.y = y
    await label(board, name, 64, y + Math.max(0, sample.height / 2 - 9), 14, { color: MUTED })
    y += Math.max(sample.height, 24) + 12
  }
  y += 48

  const groups = new Map<string, ComponentNode[]>()
  for (const node of components.values()) {
    const kind = node.name.split(' / ')[0]
    groups.set(kind, [...(groups.get(kind) || []), node])
  }
  for (const [kind, nodes] of groups) {
    await heading(kind)
    x = 64
    let rowHeight = 0
    for (const node of nodes.sort((a, b) => a.name.localeCompare(b.name))) {
      if (x > 64 && x + node.width > WIDTH - 64) { x = 64; y += rowHeight + 24; rowHeight = 0 }
      // Controls drawn for the blue header need a blue backing to be readable.
      if (/On blue/.test(node.name)) {
        const back = figma.createFrame()
        board.appendChild(back)
        back.name = 'Backing'
        await setFill(back, '#123f8c')
        back.resize(node.width + 16, node.height + 16)
        back.x = x - 8
        back.y = y - 8
      }
      board.appendChild(node)
      node.x = x
      node.y = y
      x += node.width + 24
      rowHeight = Math.max(rowHeight, node.height)
    }
    y += rowHeight + 64
  }
  board.resize(WIDTH, y)
}

async function buildScreens(page: PageNode) {
  const built = new Map<string, FrameNode>()
  let y = 0
  for (const device of ['Phone', 'Tablet', 'Desktop']) {
    const screens = DATA.screens.filter((s) => s.device === device)
    await label(page, `${device}, ${screens[0].w} px`, 0, y, 64, { bold: true, cond: true })
    y += 140
    let x = 0
    for (const screen of screens) {
      figma.notify(`Building ${device}: ${screen.title}`, { timeout: 800 })
      const frame = figma.createFrame()
      page.appendChild(frame)
      frame.name = `${device} / ${screen.title}`
      frame.resize(screen.w, screen.h)
      frame.x = x
      frame.y = y
      frame.clipsContent = true
      await setFill(frame, GROUND)
      for (const kid of screen.kids) await build(kid, frame)
      built.set(`${device}/${screen.key}`, frame)
      x += screen.w + 120
    }
    y += Math.max(...screens.map((s) => s.h)) + 200
  }

  // Clickable areas sit in their own layer group, so they are easy to hide or remove.
  for (const screen of DATA.screens) {
    const frame = built.get(`${screen.device}/${screen.key}`)!
    const spots: FrameNode[] = []
    for (const link of screen.links) {
      const target = built.get(`${screen.device}/${link.to}`)
      if (!target || target === frame) continue
      const spot = figma.createFrame()
      frame.appendChild(spot)
      spot.name = `Go to ${link.to}`
      spot.resize(link.w, link.h)
      spot.x = link.x
      spot.y = link.y
      spot.fills = []
      await spot.setReactionsAsync([
        { trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: target.id, navigation: 'NAVIGATE', transition: null, resetScrollPosition: true }] },
      ])
      spots.push(spot)
    }
    if (spots.length) figma.group(spots, frame).name = 'Prototype links'
  }
  page.flowStartingPoints = ['Phone', 'Tablet', 'Desktop'].map((d) => ({ nodeId: built.get(`${d}/home`)!.id, name: `${d} walkthrough` }))
}

async function main() {
  await loadFonts()
  const systemPage = figma.createPage()
  systemPage.name = 'MarketPrice design system'
  const screenPage = figma.createPage()
  screenPage.name = 'MarketPrice screens'
  await figma.setCurrentPageAsync(screenPage)
  createPaintStyles()
  await buildScreens(screenPage)
  await buildDesignSystem(systemPage)
  figma.viewport.scrollAndZoomIntoView(screenPage.children)
  return usedFallback
    ? 'MarketPrice design created. Archivo was not fully available, so some text uses a substitute font.'
    : 'MarketPrice design created.'
}

main().then(
  (message) => figma.closePlugin(message),
  (error) => {
    console.error(error)
    figma.closePlugin(`Could not finish: ${error instanceof Error ? error.message : String(error)}`)
  },
)
