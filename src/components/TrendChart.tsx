import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { commodityById, MARKETS, shortMarketName } from '../domain/catalog'
import { DAY } from '../domain/freshness'
import { basisKey } from '../domain/prices'
import type { CommodityId, MarketId, PriceBasis, PriceReport } from '../domain/types'
import { linearScale, niceTicks } from '../lib/chartScale'
import { formatDate, formatDateTime, formatMoney, formatTick, perUnit } from '../lib/format'

interface Props {
  commodityId: CommodityId
  basis: PriceBasis
  /** Reports inside the period, for every market, on one price basis. */
  reports: PriceReport[]
  focusMarket: MarketId
  start: number
  end: number
}

const HEIGHT = 300
const MARGIN = { top: 14, right: 14, bottom: 30, left: 52 }
/** Another market's price is only quoted beside a point if it was seen in the days just before. */
const NEARBY_MS = 5 * DAY

const time = (r: PriceReport) => Date.parse(r.observedAt)

/** One market in color, the rest in gray for context. Every point is a real entry in the report list. */
export function TrendChart({ commodityId, basis, reports, focusMarket, start, end }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [activeId, setActiveId] = useState<string | null>(null)

  useEffect(() => {
    const element = wrapRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const oldestFirst = [...reports].sort((a, b) => time(a) - time(b))
  const series = MARKETS.map((m) => ({ id: m.id, points: oldestFirst.filter((r) => r.marketId === m.id) }))
  const focus = series.find((s) => s.id === focusMarket)!.points
  const others = series.filter((s) => s.id !== focusMarket && s.points.length > 0)
  const activeIndex = focus.findIndex((r) => r.id === activeId)
  const active = focus[activeIndex]

  const minors = reports.map((r) => r.price.amountMinor)
  const ticks = niceTicks(Math.min(...minors), Math.max(...minors))
  const x = linearScale([start, end], [MARGIN.left, width - MARGIN.right])
  const y = linearScale([ticks[0]!, ticks.at(-1)!], [HEIGHT - MARGIN.bottom, MARGIN.top])
  const dateCount = width < 520 ? 3 : 6
  const dates = Array.from({ length: dateCount }, (_, i) => start + ((end - start) * i) / (dateCount - 1))

  const drawing = `${commodityId}-${basisKey(basis)}-${focusMarket}-${Math.round((end - start) / DAY)}`

  const color = commodityById[commodityId].color
  const path = (points: PriceReport[]) =>
    points.map((r, i) => `${i ? 'L' : 'M'}${x(time(r)).toFixed(1)} ${y(r.price.amountMinor).toFixed(1)}`).join('')

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (focus.length === 0) return
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left
    const nearest = focus.reduce((a, b) => (Math.abs(x(time(b)) - px) < Math.abs(x(time(a)) - px) ? b : a))
    setActiveId(nearest.id)
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = focus.length - 1
    const from = activeIndex === -1 ? last : activeIndex
    const target = {
      ArrowLeft: Math.max(0, from - 1),
      ArrowRight: Math.min(last, from + 1),
      Home: 0,
      End: last,
    }[event.key]
    if (target === undefined || last < 0) return
    event.preventDefault()
    setActiveId(focus[target]!.id)
  }

  // On a phone the longer list would hide the chart; the table below has the same prices.
  const nearby = active && width >= 520
    ? others.flatMap(({ id, points }) => {
        const before = points.findLast((r) => time(r) <= time(active) && time(active) - time(r) <= NEARBY_MS)
        return before ? [{ id, report: before }] : []
      })
    : []
  const market = shortMarketName(focusMarket)

  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <span className="font-semibold">Price in GH₵ {perUnit(basis)}</span>
        <LegendKey color={color} label={market} />
        {others.length > 0 && <LegendKey color="#b4bdcd" label="Other markets" />}
      </figcaption>
      <div
        ref={wrapRef}
        className="relative touch-pan-y"
        style={{ height: HEIGHT }}
        role="slider"
        tabIndex={0}
        aria-label={`${commodityById[commodityId].name} price reports in ${market}. Use the arrow keys to move between reports.`}
        aria-valuemin={focus.length ? 1 : 0}
        aria-valuemax={focus.length}
        aria-valuenow={activeIndex === -1 ? focus.length : activeIndex + 1}
        aria-valuetext={
          focus.length ? describe(active ?? focus.at(-1)!) : `No reports from ${market} in this period`
        }
        onPointerMove={onPointerMove}
        onPointerDown={onPointerMove}
        onPointerLeave={() => setActiveId(null)}
        onKeyDown={onKeyDown}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setActiveId(focus.at(-1)?.id ?? null)}
        onBlur={() => setActiveId(null)}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true" className="block">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(t)} y2={y(t)} stroke="#e3eaf5" />
                <text x={MARGIN.left - 8} y={y(t) + 4} textAnchor="end" className="figures fill-muted text-xs">
                  {formatTick(t)}
                </text>
              </g>
            ))}
            {dates.map((d, i) => (
              <text
                key={d}
                x={x(d)}
                y={HEIGHT - 8}
                textAnchor={i === 0 ? 'start' : i === dates.length - 1 ? 'end' : 'middle'}
                className="fill-muted text-xs"
              >
                {formatDate(d)}
              </text>
            ))}
            {others.map(({ id, points }) => (
              <g key={id}>
                <path d={path(points)} fill="none" stroke="#b4bdcd" strokeWidth="1.5" strokeLinejoin="round" />
                {points.length === 1 && <circle cx={x(time(points[0]!))} cy={y(points[0]!.price.amountMinor)} r="3" fill="#b4bdcd" />}
              </g>
            ))}
            {active && (
              <line x1={x(time(active))} x2={x(time(active))} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} stroke="#53607a" />
            )}
            {/* The line draws itself again only when it shows something else. */}
            <path
              key={drawing}
              className="draw"
              pathLength="1"
              d={path(focus)}
              fill="none"
              stroke={color}
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {focus.map((r, i) => (
              <circle
                key={`${drawing}-${r.id}`}
                className="pop"
                style={{ '--i': 900 * (i / focus.length) }}
                cx={x(time(r))}
                cy={y(r.price.amountMinor)}
                r={r === active ? 6 : focus.length > 20 ? 0 : 4}
                fill={color}
                stroke="#fff"
                strokeWidth="2"
              />
            ))}
          </svg>
        )}
        {active && (
          <div
            className="pointer-events-none absolute top-2 z-10 w-52 rounded-xl border border-line bg-white p-3 text-sm shadow-lg"
            style={x(time(active)) > width / 2 ? { right: width - x(time(active)) + 12 } : { left: x(time(active)) + 12 }}
          >
            <p className="display figures text-lg">{formatMoney(active.price)}</p>
            <p className="text-muted">
              {market}, {formatDateTime(active.observedAt)}
            </p>
            {nearby.length > 0 && (
              <>
                <p className="mt-2 border-t border-line pt-2 text-xs text-muted">Last seen elsewhere by then</p>
                <ul>
                  {nearby.map(({ id, report }) => (
                    <li key={id} className="figures flex justify-between gap-2">
                      <span className="truncate">{shortMarketName(id)}</span>
                      <span className="whitespace-nowrap">{formatMoney(report.price)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </figure>
  )
}

const describe = (r: PriceReport) => `${formatMoney(r.price)}, observed ${formatDateTime(r.observedAt)}`

const LegendKey = ({ color, label }: { color: string; label: string }) => (
  <span className="flex items-center gap-2 text-muted">
    <span className="h-[3px] w-5 rounded" style={{ backgroundColor: color }} />
    {label}
  </span>
)
