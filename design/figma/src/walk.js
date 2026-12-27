/**
 * Runs inside the app page. Turns what the browser drew into a plain layer tree:
 *   frame { k:'f', n, x, y, w, h, fill?, stroke?, sw?, grad?, dash?, r?, o?, shadow?, clip?, comp?, kids }
 *   text  { k:'t', n, x, y, w, h, lh, align, multi, runs:[{t,s,w,c,ls?,u?}], lines:[{t,x,cy,s,w,c,ls?,u?}], o? }
 *   svg   { k:'s', n, x, y, w, h, svg, comp }
 *   image { k:'i', n, x, y, w, h, img, comp? }, where img names a picture collected by build.mjs
 * Positions are relative to the parent.
 */
export function walk({ palette, mapImage }) {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const cache = new Map()
  const num = (v) => Math.round(v * 100) / 100

  /** Any CSS color to #rrggbb or #rrggbbaa; null when invisible. */
  function color(css) {
    if (!css || css === 'none' || css === 'transparent') return null
    if (cache.has(css)) return cache.get(css)
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = css
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    const toHex = (list) => list.map((v) => v.toString(16).padStart(2, '0')).join('')
    let hex = a === 0 ? null : '#' + toHex([r, g, b])
    if (hex && a < 255) {
      // Reading back a see-through color rounds it, so use the palette color it came from.
      const slack = 2 + 255 / a
      const near = palette.find((p) => [r, g, b].every((v, i) => Math.abs(v - parseInt(p.slice(1 + i * 2, 3 + i * 2), 16)) <= slack))
      hex = (near ?? hex) + toHex([a])
    }
    cache.set(css, hex)
    return hex
  }

  const clean = (s) => s.replace(/[ \t\n\r]+/g, ' ')
  const label = (s, max = 40) => clean(s || '').trim().slice(0, max)

  function hidden(el, cs, r) {
    return (
      cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0' ||
      el.classList.contains('sr-only') || el.tagName === 'NOSCRIPT' || el.tagName === 'SCRIPT' ||
      (r.width === 0 && r.height === 0 && cs.display !== 'contents') || r.bottom < 0
    )
  }

  const runStyle = (cs) => {
    let underline = null
    if (cs.textDecorationLine.includes('underline')) underline = true
    return {
      s: num(parseFloat(cs.fontSize)),
      w: Number(cs.fontWeight),
      c: color(cs.color),
      // Headings and prices are set slightly tighter. Stored as a percentage of the size.
      ...(parseFloat(cs.letterSpacing) < 0 && { ls: Math.round((parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize)) * 1000) / 10 }),
      ...(underline && { u: true }),
    }
  }

  /** Text-only content, possibly with inline bold or links, becomes one editable text layer. */
  function isRich(el) {
    if (!el.textContent.trim()) return false
    return [...el.childNodes].every((n) => n.nodeType === 3 || n.nodeType === 8 || isInlineText(n))
  }

  function isInlineText(n) {
    if (n.nodeType !== 1) return false
    const cs = getComputedStyle(n)
    return cs.display === 'inline' && !color(cs.backgroundColor) && !parseFloat(cs.borderTopWidth) && isRich(n) && !isComponent(n)
  }

  function textLayer(nodes, holder, ox, oy) {
    const runs = []
    const lines = []
    for (const node of nodes) {
      const parent = getComputedStyle(node.parentElement)
      const style = runStyle(parent)
      // A link's underline is set on the link, not on text nested inside it.
      for (let p = node.parentElement; p && p !== holder.parentElement; p = p.parentElement)
        if (getComputedStyle(p).textDecorationLine.includes('underline')) style.u = true
      let text = clean(node.data)
      if (parent.textTransform === 'capitalize') text = text.replace(/\b[a-z]/g, (c) => c.toUpperCase())
      runs.push({ t: text, ...style })
      const range = document.createRange()
      for (let i = 0; i < node.length; i++) {
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const r = range.getClientRects()[0]
        if (!r || r.width === 0) continue
        const cy = r.top + r.height / 2
        const last = lines.at(-1)
        const ch = clean(node.data[i])
        if (last && last.node === node && Math.abs(last.cy - cy) < 3) {
          last.t += ch
          last.right = r.right
        } else lines.push({ node, t: ch, x: r.left, right: r.right, cy, ...style })
      }
    }
    if (lines.length === 0) return null
    runs[0].t = runs[0].t.trimStart()
    runs.at(-1).t = runs.at(-1).t.trimEnd()
    const cs = getComputedStyle(holder)
    const lh = num(cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight))
    const tops = [...new Set(lines.map((l) => Math.round(l.cy)))].filter((v, i, a) => i === 0 || v - a[i - 1] > 4)
    const box = holder.getBoundingClientRect()
    const multi = tops.length > 1
    const left = multi ? box.left + parseFloat(cs.paddingLeft) : Math.min(...lines.map((l) => l.x))
    // Balanced headings wrap before the edge of their box, so keep the width of their longest line.
    const right = multi && !/balance/.test(cs.textWrap) ? box.right - parseFloat(cs.paddingRight) : Math.max(...lines.map((l) => l.right))
    const top = Math.min(...lines.map((l) => l.cy)) - lh / 2
    const align = /right|end/.test(cs.textAlign) ? 'RIGHT' : cs.textAlign === 'center' ? 'CENTER' : 'LEFT'
    return {
      k: 't', n: label(runs.map((r) => r.t).join('')), x: num(left - ox), y: num(top - oy), w: num(right - left), h: num(lh * tops.length),
      lh, align, multi, runs: runs.filter((r) => r.t),
      lines: lines.map(({ node: _n, right: _r, cy, x, ...l }) => ({ ...l, x: num(x - left), cy: num(cy - top) })),
    }
  }

  const textNodes = (el) => {
    const out = []
    const it = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    while (it.nextNode()) if (it.currentNode.data.trim() || out.length) out.push(it.currentNode)
    return out
  }

  /** Text the browser draws inside form controls, which has no DOM nodes to measure. */
  function controlText(el, cs, r) {
    const empty = el.tagName !== 'SELECT' && !el.value
    let t = el.tagName === 'SELECT' ? el.selectedOptions[0].text : el.value || el.placeholder || ''
    if (el.type === 'datetime-local') t = el.value ? el.value.split('T')[0].split('-').reverse().join('/') + ', ' + el.value.split('T')[1] : 'dd/mm/yyyy, --:--'
    if (!t) return null
    const style = { ...runStyle(cs), ...(empty && { c: '#5a677c' }) }
    const lh = parseFloat(cs.lineHeight) || 24
    const top = el.tagName === 'TEXTAREA' ? parseFloat(cs.paddingTop) + 1 : (r.height - lh) / 2
    return {
      k: 't', n: label(t), x: 13, y: num(top), w: num(r.width - 26), h: lh, lh, align: 'LEFT', multi: false,
      runs: [{ t, ...style }], lines: [{ t, ...style, x: 0, cy: lh / 2 }],
    }
  }

  const ICONS = { '#ffc933': 'Logo mark' }

  /** Every visible shadow as [color, down, blur, spread]. */
  function shadows(css) {
    if (!css || css === 'none') return []
    return css.split(/,(?![^(]*\))/).filter((s) => !/inset/.test(s)).flatMap((s) => {
      const lengths = s.match(/-?[\d.]+px/g).map(parseFloat)
      const c = color(s.replace(/-?[\d.]+px/g, '').trim())
      return c ? [[c, lengths[1], lengths[2], lengths[3] ?? 0]] : []
    })
  }

  /** The map picture is one image. Pins, buttons and the credit stay editable on top of it. */
  function mapLayer(el, r, ox, oy, out) {
    const kids = [{ k: 'i', n: 'Map picture', x: 0, y: 0, w: num(r.width), h: num(r.height), img: mapImage }]
    out.push({ k: 'f', n: 'Map', x: num(r.left - ox), y: num(r.top - oy), w: num(r.width), h: num(r.height), clip: true, kids })
    for (const part of el.querySelectorAll('.pin, .leaflet-control')) visit(part, r.left, r.top, kids)
  }

  function svgLayer(el, ox, oy, out) {
    const r = el.getBoundingClientRect()
    const copy = el.cloneNode(true)
    const from = [el, ...el.querySelectorAll('*')]
    ;[copy, ...copy.querySelectorAll('*')].forEach((node, i) => {
      const cs = getComputedStyle(from[i])
      for (const p of ['fill', 'stroke']) {
        const c = cs[p] === 'none' ? null : color(cs[p])
        node.setAttribute(p, c ?? 'none')
      }
      for (const a of ['class', 'style', 'aria-hidden']) node.removeAttribute(a)
    })
    copy.querySelectorAll('text').forEach((t) => t.remove())
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    copy.setAttribute('width', num(r.width))
    copy.setAttribute('height', num(r.height))
    let svg = copy.outerHTML
    // An icon can sit on its own colored circle, which is CSS rather than part of the drawing.
    const box = getComputedStyle(el)
    const back = color(box.backgroundColor)
    if (back) {
      const pad = parseFloat(box.paddingLeft)
      const inner = r.width - pad * 2
      const attrs = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']
        .filter((name) => copy.hasAttribute(name)).map((name) => `${name}="${copy.getAttribute(name)}"`).join(' ')
      const rx = Math.min(parseFloat(box.borderTopLeftRadius) || 0, r.width / 2)
      svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${num(r.width)}" height="${num(r.height)}" viewBox="0 0 ${num(r.width)} ${num(r.height)}" fill="none">` +
        `<rect width="${num(r.width)}" height="${num(r.height)}" rx="${num(rx)}" fill="${back}"/>` +
        `<g transform="translate(${pad} ${pad}) scale(${num(inner / el.viewBox.baseVal.width)})" ${attrs}>${copy.innerHTML}</g></svg>`
    }
    const small = r.width <= 48
    const known = Object.keys(ICONS).find((c) => svg.includes(`fill="${c}"`))
    out.push({
      k: 's', n: small ? (known ? ICONS[known] : 'Icon') : 'Chart lines', x: num(r.left - ox), y: num(r.top - oy), w: num(r.width), h: num(r.height), svg,
      ...(small && known && { comp: `Icon / ${ICONS[known]} / ${Math.round(r.width)}` }),
    })
    for (const t of el.querySelectorAll('text')) {
      const b = t.getBoundingClientRect()
      const cs = getComputedStyle(t)
      const style = { s: parseFloat(cs.fontSize), w: Number(cs.fontWeight), c: color(cs.fill) }
      const align = { start: 'LEFT', middle: 'CENTER', end: 'RIGHT' }[cs.textAnchor]
      out.push({
        k: 't', n: `Axis ${t.textContent}`, x: num(b.left - ox), y: num(b.top + b.height / 2 - 8 - oy), w: num(b.width), h: 16, lh: 16, align, multi: false,
        runs: [{ t: t.textContent, ...style }], lines: [{ t: t.textContent, ...style, x: 0, cy: 8 }],
      })
    }
  }

  const page = innerWidth >= 1000 ? 'Desktop' : innerWidth >= 700 ? 'Tablet' : 'Phone'
  function isComponent(el) {
    const cl = el.classList
    const active = () => label(el.querySelector('[aria-current=page]:not(.btn)')?.textContent) || 'None active'
    if (el.tagName === 'HEADER') return page === 'Phone' ? 'Header / Phone' : `Header / ${page} / ${active()}`
    if (el.tagName === 'FOOTER') return `Footer / ${page}`
    if (el.tagName === 'NAV' && cl.contains('fixed')) return `Bottom navigation / ${active()}`
    if (cl.contains('btn')) {
      const kind = cl.contains('btn-board') ? 'Primary' : 'Outline'
      return `Button / ${kind} / ${label(el.textContent)}`
    }
    const radio = el.tagName === 'LABEL' && el.querySelector('input[type=radio]')
    if (radio) {
      const invalid = cl.contains('border-danger') ? 'Error' : radio.checked ? 'Selected' : 'Default'
      return `Choice / ${invalid} / ${label(el.innerText)}`
    }
    if (el.tagName === 'SPAN' && cl.contains('px-1.5')) {
      const t = label(el.textContent)
      return `${/est$/.test(t) ? 'Rank tag' : 'Status tag'} / ${t}`
    }
    if (cl.contains('pin')) return `Map pin / ${cl.contains('pin-selected') ? 'Selected' : 'Default'} / ${label(el.firstElementChild.textContent)}`
    if (el.type === 'checkbox') return `Checkbox / ${el.checked ? 'Checked' : 'Empty'}`
    return null
  }

  function frameName(el) {
    const heading = el.querySelector('h1,h2,h3')
    const names = { MAIN: 'Main', SECTION: 'Section', FORM: 'Report form', TABLE: 'Table', THEAD: 'Table head', TBODY: 'Table body', ASIDE: 'Aside', NAV: 'Navigation', FIELDSET: 'Field', FIGURE: 'Chart', DL: 'Details', UL: 'List', OL: 'List' }
    if (el.tagName === 'TR' || el.tagName === 'LI') return `Row, ${label(el.querySelector('th,a,.font-semibold,td')?.textContent, 24) || 'item'}`
    if (el.tagName === 'FIELDSET') return `Field, ${label(el.querySelector('legend')?.textContent)}`
    if (el.dataset.bar !== undefined) return 'Price bar'
    if (el.matches('input,select,textarea')) return `Input, ${el.name}`
    const base = names[el.tagName]
    if (base) return heading && ['SECTION', 'ASIDE'].includes(el.tagName) ? `${base}, ${label(heading.textContent)}` : base
    return el.classList.contains('panel') ? 'Panel' : el.tagName === 'A' ? 'Link area' : 'Group'
  }

  const KEEP = new Set(['MAIN', 'SECTION', 'FORM', 'TABLE', 'THEAD', 'TBODY', 'TR', 'LI', 'UL', 'OL', 'DL', 'ASIDE', 'FIELDSET', 'FIGURE', 'NAV'])

  function visit(el, ox, oy, out) {
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    if (hidden(el, cs, r)) return
    if (el.tagName === 'svg') return svgLayer(el, ox, oy, out)
    if (el.classList.contains('leaflet-container')) return mapLayer(el, r, ox, oy, out)
    if (el.tagName === 'IMG') {
      const name = el.src.match(/(tomatoes|onions|pepper)/)[1]
      const title = name[0].toUpperCase() + name.slice(1)
      return void out.push({ k: 'i', n: title, x: num(r.left - ox), y: num(r.top - oy), w: num(r.width), h: num(r.height), img: name, comp: `Photo / ${title} / ${Math.round(r.width)}` })
    }

    const comp = isComponent(el)
    const fill = color(cs.backgroundColor)
    const sides = ['Top', 'Right', 'Bottom', 'Left']
    const sw = sides.map((s) => (cs[`border${s}Style`] === 'none' ? 0 : parseFloat(cs[`border${s}Width`])))
    const widest = sides[sw.indexOf(Math.max(...sw))]
    const stroke = Math.max(...sw) > 0 ? color(cs[`border${widest}Color`]) : null
    const inset = /inset/.test(cs.boxShadow) && /3px/.test(cs.boxShadow)
    const drop = shadows(cs.boxShadow)
    const grad = cs.backgroundImage.startsWith('linear-gradient') ? cs.backgroundImage.match(/(?:rgb|oklab|oklch|color)\([^)]*\)/g).map(color) : null
    const control = el.matches('input,select,textarea')
    const own = comp || fill || grad || stroke || drop.length || inset || control || KEEP.has(el.tagName)
    const o = num(Number(cs.opacity))

    let kids = out
    let kx = ox
    let ky = oy
    let frame = null
    if (own) {
      frame = {
        k: 'f', n: comp ?? frameName(el), x: num(r.left - ox), y: num(r.top - oy), w: num(r.width), h: num(r.height), kids: [],
        ...(fill && { fill }),
        ...(grad && { grad }),
        ...(stroke && { stroke, sw }),
        ...(stroke && cs[`border${widest}Style`] === 'dashed' && { dash: true }),
        ...(parseFloat(cs.borderTopLeftRadius) || parseFloat(cs.borderTopRightRadius)
          ? { r: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map((v) => Math.min(num(parseFloat(v)), 999)) }
          : {}),
        ...(o < 1 && { o }),
        ...(drop.length && { shadow: drop }),
        ...(cs.overflow === 'hidden' && { clip: true }),
        ...(comp && { comp }),
      }
      out.push(frame)
      kids = frame.kids
      kx = r.left
      ky = r.top
      if (inset) kids.push({ k: 'f', n: 'Active marker', x: 0, y: 0, w: num(r.width), h: 3, fill: '#2f5f98', kids: [] })
    }
    if (el.matches('header a[aria-current=page]:not(.btn)'))
      out.push({ k: 'f', n: 'Active marker', x: num(r.left + 12 - ox), y: num(r.bottom - 4 - oy), w: num(r.width - 24), h: 4, fill: '#2f5f98', r: [4, 4, 0, 0], kids: [] })
    if (el.classList.contains('pin'))
      kids.push({ k: 's', n: 'Tip', x: num(r.width / 2 - 8), y: num(r.height - 2), w: 16, h: 9, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9" viewBox="0 0 16 9" fill="none"><path d="M0 0h16L8 9z" fill="#2f5f98"/></svg>' })

    if (el.type === 'checkbox') {
      Object.assign(frame, { r: [3, 3, 3, 3], stroke: el.checked ? '#2f5f98' : '#5a677c', sw: [1, 1, 1, 1], fill: el.checked ? '#2f5f98' : '#ffffff' })
      if (el.checked) kids.push({ k: 's', n: 'Check', x: 3, y: 3, w: 14, h: 14, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7.5l3.5 3.5L12 3.5" stroke="#ffffff" stroke-width="2.5"/></svg>' })
      return
    }
    if (control) {
      const text = controlText(el, cs, r)
      if (text) kids.push(text)
      if (el.tagName === 'SELECT') kids.push({ k: 's', n: 'Chevron', x: num(r.width - 26), y: num(r.height / 2 - 6), w: 12, h: 12, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="#1e2b3f" stroke-width="1.6"/></svg>' })
      return
    }

    if (isRich(el)) {
      const t = textLayer(textNodes(el), el, kx, ky)
      if (t) kids.push(!own && o < 1 ? { ...t, o } : t)
      return
    }
    // Text beside a tag or icon: keep each unbroken stretch of a sentence in one layer.
    let stretch = []
    const flush = () => {
      while (stretch.length && !stretch.at(-1).textContent.trim()) stretch.pop()
      // A label on its own keeps its own line height.
      if (stretch.length === 1 && stretch[0].nodeType === 1) visit(stretch[0], kx, ky, kids)
      else if (stretch.length) {
        const t = textLayer(stretch.flatMap((n) => (n.nodeType === 3 ? [n] : textNodes(n))), el, kx, ky)
        if (t) kids.push(t)
      }
      stretch = []
    }
    const flows = !/flex|grid/.test(cs.display)
    for (const child of el.childNodes) {
      if (child.nodeType === 3 ? child.data.trim() || stretch.length : flows && isInlineText(child)) stretch.push(child)
      else if (child.nodeType === 1) {
        flush()
        visit(child, kx, ky, kids)
      }
    }
    flush()
  }

  const root = document.getElementById('root').firstElementChild
  const kids = []
  for (const child of root.children) visit(child, 0, 0, kids)
  // The phone's fixed bar must stay above everything else.
  const links = []
  for (const a of document.querySelectorAll('main a[href], header a[href], footer a[href], nav.fixed a[href], button, label')) {
    const r = a.getBoundingClientRect()
    if (!r.width || r.bottom < 0 || a.classList.contains('sr-only')) continue
    const href = a.getAttribute('href')
    const text = label(a.textContent)
    let to = null
    if (href) to = href === '/' ? 'home' : /^\/compare/.test(href) ? 'compare' : /^\/map.*market=kumasi-central/.test(href) ? 'market' : /^\/map/.test(href) ? 'map' : /^\/commodities/.test(href) ? 'trends' : /^\/report/.test(href) ? 'report' : /^\/guide/.test(href) ? 'guide' : null
    else if (/^Submit/.test(text)) to = 'confirmation'
    else if (text === 'Report another price') to = 'report'
    else if (text === 'Show all markets') to = 'map'
    else if (a.closest('[data-place=kumasi-central]')) to = a.getAttribute('aria-expanded') === 'true' ? 'map' : 'market'
    else if (a.querySelector('input[name=type][value=wholesale]')) to = 'wholesale'
    else if (a.querySelector('input[name=type][value=retail]')) to = 'home'
    if (to) links.push({ to, x: num(r.left), y: num(r.top), w: num(r.width), h: num(r.height) })
  }
  return { w: innerWidth, h: Math.ceil(root.getBoundingClientRect().height), kids, links }
}
