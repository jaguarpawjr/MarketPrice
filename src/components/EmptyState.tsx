import type { ReactNode } from 'react'

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="panel flex flex-col items-start gap-3 p-6">
      <h2 className="display text-xl">{title}</h2>
      <div className="max-w-xl text-muted">{children}</div>
    </div>
  )
}
