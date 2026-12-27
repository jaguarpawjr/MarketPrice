import { useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { LineIcon, Logo } from './icons'

const NAV = [
  { to: '/', label: 'Prices', icon: 'prices', match: /^\/$/ },
  { to: '/compare', label: 'Compare', icon: 'compare', match: /^\/compare/ },
  { to: '/commodities/tomatoes', label: 'Trends', icon: 'trends', match: /^\/commodities/ },
] as const

export function Layout() {
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  // Move scroll and keyboard focus to the new page, as a full page load would.
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  const isActive = (match: RegExp) => match.test(pathname)

  return (
    <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
      <a href="#main" className="btn btn-sign fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0">
        Skip to content
      </a>
      <header className="on-board bg-board text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="MarketPrice home" className="rounded">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive(item.match) ? 'page' : undefined}
                className="flex h-16 items-center border-b-4 border-transparent px-4 pt-1 font-semibold text-board-soft hover:text-white aria-[current=page]:border-sign aria-[current=page]:text-white"
              >
                {item.label}
              </Link>
            ))}
            <Link to="/report" aria-current={pathname === '/report' ? 'page' : undefined} className="btn btn-sign ml-3">
              Report a price
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-12 border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted sm:px-6 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl">
            <strong className="text-ink">Prototype with sample data.</strong> Prices shown are illustrative. They are not
            real or official market prices.
          </p>
          <Link to="/guide" className="link w-fit whitespace-nowrap">
            How to read these prices
          </Link>
        </div>
      </footer>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {[...NAV, { to: '/report', label: 'Report', icon: 'report', match: /^\/report/ } as const].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            aria-current={isActive(item.match) ? 'page' : undefined}
            className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
              isActive(item.match) ? 'text-board shadow-[inset_0_3px_0_var(--color-board)]' : 'text-muted'
            }`}
          >
            <LineIcon name={item.icon} />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
