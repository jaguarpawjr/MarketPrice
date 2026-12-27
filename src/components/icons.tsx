import type { ReactNode } from 'react'
import { commodityById } from '../domain/catalog'
import type { CommodityId } from '../domain/types'

const LEAF = '#2f6b2a'

const PRODUCE: Record<CommodityId, (color: string) => ReactNode> = {
  tomatoes: (color) => (
    <>
      <path d="M12 7c5.5-1.6 9.5 1.4 9.5 6.4 0 5-4.2 8.1-9.5 8.1s-9.5-3.1-9.5-8.1C2.5 8.4 6.5 5.4 12 7z" fill={color} />
      <path d="M12 2.5v4.2M12 7 7.5 5.6M12 7l4.5-1.4M12 7l-2.4 3M12 7l2.4 3" stroke={LEAF} strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </>
  ),
  onions: (color) => (
    <>
      <path d="M12 2c.3 3 1.2 4.2 4 5.6 3.2 1.6 5 3.9 5 6.9 0 4.3-4 6.5-9 6.5s-9-2.2-9-6.5c0-3 1.8-5.3 5-6.9C10.8 6.2 11.7 5 12 2z" fill={color} />
      <path d="M12 7.5c-3.6 3.4-3.6 9 0 12.5M12 7.5c3.6 3.4 3.6 9 0 12.5" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" fill="none" />
    </>
  ),
  pepper: (color) => (
    <>
      <path d="M15.5 6.5c3 .4 4.7 2.7 4 5.7-1.2 5.3-7.2 9.3-16 9.3 5-2 6.4-4.9 7-9 .5-3.9 2-6.3 5-6z" fill={color} />
      <path d="M16 6.8c0-2 .8-3.4 2.5-4.3" stroke={LEAF} strokeWidth="2" strokeLinecap="round" fill="none" />
    </>
  ),
}

export function CommodityIcon({ id, className = 'size-6' }: { id: CommodityId; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      {PRODUCE[id](commodityById[id].color)}
    </svg>
  )
}

const LINE_ICONS = {
  prices: <path d="M4 5h16v14H4zM4 10h16M10 10v9" />,
  compare: <path d="M4 6h15M4 12h9M4 18h12" />,
  trends: <path d="M4 17l5-6 4 3 7-8" />,
  report: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  alert: <path d="M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.1" />,
}

export function LineIcon({ name, className = 'size-6' }: { name: keyof typeof LINE_ICONS; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {LINE_ICONS[name]}
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <path d="M3 4h17l9 12-9 12H3z" fill="#ffc933" />
        <circle cx="22" cy="16" r="2.2" fill="#123f8c" />
        <path d="M7 21.5V11l4.5 5L16 11v10.5" fill="none" stroke="#123f8c" strokeWidth="2.8" />
      </svg>
      <span className="display text-2xl">MarketPrice</span>
    </span>
  )
}
