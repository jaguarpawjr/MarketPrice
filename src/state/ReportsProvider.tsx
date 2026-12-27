import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PriceReportRepository } from '../data/repository'
import type { MarketLocation, NewPriceReport, PriceReport } from '../domain/types'
import { ReportsContext, type ReportsState } from './reportsContext'

interface Props {
  repository: PriceReportRepository
  children: ReactNode
}

export function ReportsProvider({ repository, children }: Props) {
  const [reports, setReports] = useState<PriceReport[]>([])
  const [locations, setLocations] = useState<MarketLocation[]>([])
  const [status, setStatus] = useState<ReportsState['status']>('loading')
  const [attempt, setAttempt] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false
    Promise.all([repository.listReports(), repository.listLocations()]).then(
      ([loaded, places]) => {
        if (cancelled) return
        setReports(loaded)
        setLocations(places)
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
    if (status !== 'ready') return
    let cancelled = false
    // Picks up what others have reported. If it fails, the prices already on screen stay.
    const timer = setInterval(() => {
      setNow(Date.now())
      repository.listReports().then((loaded) => !cancelled && setReports(loaded), () => {})
    }, 60_000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [repository, status])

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

  const value = useMemo(() => ({ status, reports, locations, now, retry, submit }), [status, reports, locations, now, retry, submit])
  return <ReportsContext value={value}>{children}</ReportsContext>
}
