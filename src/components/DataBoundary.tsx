import type { ReactNode } from 'react'
import { useReports } from '../state/reportsContext'
import { LineIcon } from './icons'

/** Loading and failure states, shared by every view that needs reports. */
export function DataBoundary({ children }: { children: ReactNode }) {
  const { status, retry } = useReports()

  if (status === 'loading') {
    return (
      <div role="status" className="panel p-4">
        <span className="sr-only">Loading price reports</span>
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="flex animate-pulse justify-between gap-6 border-line py-4 not-last:border-b">
            <div className="h-5 w-40 rounded bg-wash" />
            <div className="h-5 w-24 rounded bg-wash" />
          </div>
        ))}
      </div>
    )
  }
  if (status === 'error') {
    return (
      <div role="alert" className="panel flex flex-col items-start gap-3 p-6">
        <h2 className="display flex items-center gap-2 text-xl">
          <LineIcon name="alert" className="size-6 text-danger" />
          Price reports did not load
        </h2>
        <p className="text-muted">Check your connection, then try again.</p>
        <button type="button" className="btn btn-board" onClick={retry}>
          Try again
        </button>
      </div>
    )
  }
  return children
}
