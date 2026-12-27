/**
 * Builds the MarketPrice design file from layers captured from the running app (DATA is added by build.mjs).
 * In a file it built before, it saves a version, then replaces its own frames and leaves everything else alone.
 */

interface Run { t: string; s: number; w: number; c: string; ls?: number; u?: boolean }
interface Base { n: string; x: number; y: number; w: number; h: number; o?: number }
interface FrameLayer extends Base {
  k: 'f'; kids: Layer[]; fill?: string; grad?: string[]; stroke?: string; sw?: number[]; dash?: boolean; r?: number[]; shadow?: [string, number, number, number][]; clip?: boolean; comp?: string
}
interface TextLayer extends Base { k: 't'; lh: number; align: 'LEFT' | 'CENTER' | 'RIGHT'; multi: boolean; runs: Run[] }
interface SvgLayer extends Base { k: 's'; svg: string; comp?: string }
interface ImageLayer extends Base { k: 'i'; img: string; comp?: string }
type Layer = FrameLayer | TextLayer | SvgLayer | ImageLayer
type ComponentLayer = FrameLayer | SvgLayer | ImageLayer
interface Screen { key: string; title: string; device: string; w: number; h: number; kids: Layer[]; links: { to: string; x: number; y: number; w: number; h: number }[] }
declare const DATA: { colors: Record<string, string>; images: Record<string, string>; screens: Screen[] }

const GROUND = '#f7f9fc'
const INK = '#1e2b3f'
const MUTED = '#5a677c'
const BOARD = '#2f5f98'

// ---------- Variables and styles ----------

/** The name of each color in the app's stylesheet, shown to developers in Figma. */
const CSS: Record<string, string> = {
  'Brand / Board blue': 'board', 'Brand / Deep blue': 'board-deep', 'Brand / Sign yellow': 'sign', 'Text / Ink': 'ink', 'Text / Muted': 'muted',
  'Surface / Ground': 'ground', 'Surface / Wash': 'wash', 'Surface / Sky': 'sky', 'Border / Line': 'line', 'Border / Control': 'control',
  'Freshness / Recent': 'recent', 'Freshness / Aging': 'aging', 'Freshness / Stale': 'stale', 'Feedback / Error': 'danger', 'Feedback / Error wash': 'danger-wash',
}
/** Colors an earlier version of this plugin made that the app no longer uses. */
const RETIRED = ['Brand/Soft blue']

const variables = new Map<string, Variable>()
const textStyles = new Map<string, TextStyle>()
const shadowStyles = new Map<string, EffectStyle>()
const imageHashes = new Map<string, string>()

function rgb(hex: string): RGB {
  const part = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255
  return { r: part(1), g: part(3), b: part(5) }
}
const alpha = (hex: string) => (hex.length > 7 ? parseInt(hex.slice(7), 16) / 255 : 1)

function solid(hex: string): SolidPaint {
  const paint: SolidPaint = { type: 'SOLID', color: rgb(hex), opacity: alpha(hex) }
  const variable = variables.get(hex.slice(0, 7))
  return variable ? figma.variables.setBoundVariableForPaint(paint, 'color', variable) : paint
}

async function createVariables() {
  const collections = await figma.variables.getLocalVariableCollectionsAsync()
  let collection = collections.find((c) => c.name === 'Color')
  if (!collection) {
    collection = figma.variables.createVariableCollection('Color')
    collection.renameMode(collection.modes[0].modeId, 'Light')
  }
  const { id, modes } = collection
  const existing = (await figma.variables.getLocalVariablesAsync('COLOR')).filter((v) => v.variableCollectionId === id)
  for (const [title, hex] of Object.entries(DATA.colors)) {
    const name = title.replace(' / ', '/')
    const variable = existing.find((v) => v.name === name) || figma.variables.createVariable(name, collection, 'COLOR')
    variable.setValueForMode(modes[0].modeId, rgb(hex))
    variable.scopes = ['ALL_FILLS', 'STROKE_COLOR']
    if (CSS[title]) variable.setVariableCodeSyntax('WEB', `var(--color-${CSS[title]})`)
    variables.set(hex, variable)
  }
  return existing.filter((v) => RETIRED.includes(v.name))
}

const setFill = (node: FrameNode | ComponentNode | TextNode, hex: string) => { node.fills = [solid(hex)] }
const setStroke = (node: FrameNode | ComponentNode, hex: string) => { node.strokes = [solid(hex)] }

const SHADOW_NAMES: Record<number, string> = { 1: 'Shadow/Panel', 4: 'Shadow/Pin', 10: 'Shadow/Popover' }

function shadowStyleFor(shadow: [string, number, number, number][]): EffectStyle {
  const key = JSON.stringify(shadow)
  let style = shadowStyles.get(key)
  if (!style) {
    style = figma.createEffectStyle()
    style.name = SHADOW_NAMES[shadow[0][1]] || `Shadow/${shadow[0][1]} down`
    style.effects = shadow.map(([hex, y, radius, spread]) => ({
      type: 'DROP_SHADOW', color: Object.assign({ a: alpha(hex) }, rgb(hex)), offset: { x: 0, y }, radius, spread, visible: true, blendMode: 'NORMAL',
    }))
    shadowStyles.set(key, style)
  }
  return style
}

function imagePaint(name: string): ImagePaint {
  let hash = imageHashes.get(name)
  if (!hash) {
    hash = figma.createImage(figma.base64Decode(DATA.images[name])).hash
    imageHashes.set(name, hash)
  }
  return { type: 'IMAGE', scaleMode: 'FILL', imageHash: hash }
}

// ---------- Fonts ----------

const WEIGHTS: Record<number, string> = { 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold' }
const fonts = new Map<number, FontName>()
let usedFallback = false

async function loadFonts() {
  const available = (await figma.listAvailableFontsAsync()).map((f) => f.fontName)
  const plain = (style: string) => style.replace(/[\s-]/g, '').toLowerCase()
  const find = (family: string, style: string) => available.find((f) => f.family === family && plain(f.style) === plain(style))
  // New text layers start in Inter, so it must be loaded as well.
  const inter: FontName = { family: 'Inter', style: 'Regular' }
  for (const [weight, style] of Object.entries(WEIGHTS)) {
    const figtree = find('Figtree', style)
    if (!figtree) usedFallback = true
    fonts.set(Number(weight), figtree || find('Inter', style) || inter)
  }
  await Promise.all([inter, ...fonts.values()].map((f) => figma.loadFontAsync(f)))
}

const bucket = (w: number) => Math.min(700, Math.max(400, Math.round(w / 100) * 100))
const fontFor = (weight: number) => fonts.get(bucket(weight))!

function textStyleFor(run: Run, lh: number): TextStyle {
  const key = `${run.ls ? 'Display' : 'Text'}/${Math.round(run.s)} on ${Math.round(lh)}/${WEIGHTS[bucket(run.w)]}`
  let style = textStyles.get(key)
  if (!style) {
    style = figma.createTextStyle()
    style.name = key
    style.fontName = fontFor(run.w)
    style.fontSize = run.s
    style.lineHeight = { unit: 'PIXELS', value: lh }
    if (run.ls) style.letterSpacing = { unit: 'PERCENT', value: run.ls }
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
  setFill(node, main.c)
  let at = 0
  for (const run of layer.runs) {
    const end = at + run.t.length
    if (run !== main) {
      if (run.w !== main.w) node.setRangeFontName(at, end, fontFor(run.w))
      if (run.s !== main.s) node.setRangeFontSize(at, end, run.s)
      if (run.c !== main.c) node.setRangeFills(at, end, [solid(run.c)])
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
  for (const part of node.findAll((n) => 'fills' in n)) {
    const shape = part as VectorNode
    for (const prop of ['fills', 'strokes'] as const) {
      const paints = shape[prop]
      if (paints === figma.mixed || !paints.length) continue
      shape[prop] = paints.map((p) => {
        if (p.type !== 'SOLID') return p
        const hex = '#' + [p.color.r, p.color.g, p.color.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
        const variable = variables.get(hex)
        return variable ? figma.variables.setBoundVariableForPaint(p, 'color', variable) : p
      })
    }
  }
  return node
}

async function fillFrame(node: Parent, layer: FrameLayer) {
  node.name = layer.n
  node.resize(Math.max(layer.w, 0.01), Math.max(layer.h, 0.01))
  if (layer.grad) {
    const stops = layer.grad.map((hex, i, all) => ({ position: i / (all.length - 1), color: Object.assign({ a: alpha(hex) }, rgb(hex)) }))
    // Runs from top to bottom.
    node.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: stops }]
  } else if (layer.fill) setFill(node, layer.fill)
  else node.fills = []
  if (layer.stroke && layer.sw) {
    setStroke(node, layer.stroke)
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
  if (layer.shadow) await node.setEffectStyleIdAsync(shadowStyleFor(layer.shadow).id)
  node.clipsContent = !!layer.clip
  for (const kid of layer.kids) await build(kid, node)
}

/** Same name and same drawing means the same component. */
function componentKey(layer: ComponentLayer): string {
  const shape = (l: Layer): unknown =>
    l.k === 't' ? [Math.round(l.x), Math.round(l.y), l.runs] : l.k === 's' ? [Math.round(l.x), Math.round(l.w), l.svg.length] : l.k === 'i' ? [Math.round(l.x), Math.round(l.w), l.img]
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

async function componentFor(layer: ComponentLayer): Promise<ComponentNode> {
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
  } else if (layer.k === 'i') {
    node.resize(layer.w, layer.h)
    node.fills = [imagePaint(layer.img)]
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
    node = (await componentFor(layer as ComponentLayer)).createInstance()
    parent.appendChild(node)
  } else if (layer.k === 's') {
    node = buildSvg(layer)
    parent.appendChild(node)
  } else if (layer.k === 'i') {
    const picture = figma.createRectangle()
    parent.appendChild(picture)
    picture.name = layer.n
    picture.resize(layer.w, layer.h)
    picture.fills = [imagePaint(layer.img)]
    node = picture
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

async function label(parent: Parent | PageNode, text: string, x: number, y: number, size: number, opts: { bold?: boolean; color?: string; width?: number } = {}) {
  const node = figma.createText()
  parent.appendChild(node)
  node.fontName = fontFor(opts.bold ? 600 : 400)
  node.fontSize = size
  node.characters = text
  setFill(node, opts.color || INK)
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
  setFill(board, '#ffffff')
  board.resize(WIDTH, 1000)

  const band = figma.createFrame()
  board.appendChild(band)
  band.name = 'Cover'
  band.resize(WIDTH, 240)
  setFill(band, BOARD)
  await label(band, 'MarketPrice', 64, 64, 64, { bold: true, color: '#ffffff' })
  await label(band, 'Design system. Trader-reported prices for five markets in Ghana. All prices shown are sample data.', 64, 152, 18, { color: '#ffffff' })

  let y = 300
  const heading = async (text: string) => {
    await label(board, text, 64, y, 32, { bold: true })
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
    setFill(chip, hex)
    setStroke(chip, '#dfe6ef')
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
    setFill(sample, INK)
    sample.x = 400
    sample.y = y
    await label(board, name.replace(/\//g, ' / '), 64, y + Math.max(0, sample.height / 2 - 9), 14, { color: MUTED })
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
    await label(page, `${device}, ${screens[0].w} px`, 0, y, 64, { bold: true })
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
      setFill(frame, GROUND)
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

/** Finds a page this plugin made before, with the layers it drew there, or adds the page. */
async function openPage(name: string, mine: (node: SceneNode) => boolean) {
  const found = figma.root.children.find((p) => p.name === name)
  if (!found) {
    const page = figma.createPage()
    page.name = name
    return { page, old: [] as SceneNode[] }
  }
  await found.loadAsync()
  return { page: found, old: found.children.filter(mine) }
}

async function main() {
  await loadFonts()
  const system = await openPage('Design system', (n) => n.type === 'FRAME' && n.name === 'Design system')
  const screens = await openPage('Screens', (n) =>
    n.type === 'FRAME' ? /^(Phone|Tablet|Desktop) \/ /.test(n.name) : n.type === 'TEXT' && /^(Phone|Tablet|Desktop), \d+ px$/.test(n.characters))
  const updating = system.old.length + screens.old.length > 0
  // Without a saved version there is no easy way back, so a failure here stops the update.
  if (updating) await figma.saveVersionHistoryAsync('Before MarketPrice update', 'Saved by the MarketPrice design builder before it replaced its frames.')
  const oldStyles = [
    ...(await figma.getLocalTextStylesAsync()).filter((s) => /^(Text|Display)\/\d+ on \d+\//.test(s.name)),
    ...(await figma.getLocalEffectStylesAsync()).filter((s) => /^Shadow\/(Raised|Panel|Pin|Popover)$/.test(s.name)),
  ]

  await figma.setCurrentPageAsync(screens.page)
  const retired = await createVariables()
  await buildScreens(screens.page)
  await buildDesignSystem(system.page)
  // The old design goes last, so a failure above never leaves the file empty.
  for (const item of [...screens.old, ...system.old, ...oldStyles, ...retired]) item.remove()

  figma.viewport.scrollAndZoomIntoView(screens.page.children)
  const done = updating ? 'MarketPrice design updated. The old one is in the version history.' : 'MarketPrice design created.'
  return usedFallback ? `${done} Figtree was not fully available, so some text uses a substitute font.` : done
}

main().then(
  (message) => figma.closePlugin(message),
  (error) => {
    console.error(error)
    figma.closePlugin(`Could not finish: ${error instanceof Error ? error.message : String(error)}`)
  },
)
