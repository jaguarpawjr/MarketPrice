import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PriceReportRepository } from '../data/repository'
import type { NewPriceReport, PriceReport } from '../domain/types'
import { ReportsContext, type ReportsState } from './reportsContext'

interface Props {
  repository: PriceReportRepository
  children: ReactNode
}

export function ReportsProvider({ repository, children }: Props) {
  const [reports, setReports] = useState<PriceReport[]>([])
  const [status, setStatus] = useState<ReportsState['status']>('loading')
  const [attempt, setAttempt] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false
    repository.listReports().then(
      (loaded) => {
        if (cancelled) return
        setReports(loaded)
        setNow(Date.now())
        setStatus('ready')
      },
      () => {
        if (!cancelled) setStatus('error')
      },
    )
    return () => {
      cancelled = true
    }
  }, [repository, attempt])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const submit = useCallback(
    async (input: NewPriceReport) => {
      const saved = await repository.submitReport(input)
      setReports((current) => (current.some((r) => r.id === saved.id) ? current : [...current, saved]))
      setNow(Date.now())
      return saved
    },
    [repository],
  )

  const value = useMemo(() => ({ status, reports, now, retry, submit }), [status, reports, now, retry, submit])
  return <ReportsContext value={value}>{children}</ReportsContext>
}
