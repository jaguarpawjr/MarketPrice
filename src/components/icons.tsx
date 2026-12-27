const LINE_ICONS = {
  prices: <path d="M4 5h16v14H4zM4 10h16M10 10v9" />,
  compare: <path d="M4 6h15M4 12h9M4 18h12" />,
  trends: <path d="M4 17l5-6 4 3 7-8" />,
  map: <path d="M12 21c4.5-5 7-8.3 7-11.3A7 7 0 0 0 5 9.7C5 12.7 7.5 16 12 21zM12 7.500a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.600z" />,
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
        <circle cx="22" cy="16" r="2.2" fill="#2f5f98" />
        <path d="M7 21.5V11l4.5 5L16 11v10.5" fill="none" stroke="#2f5f98" strokeWidth="2.8" />
      </svg>
      <span className="display text-2xl">MarketPrice</span>
    </span>
  )
}
