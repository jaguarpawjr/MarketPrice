import { createContext, useContext } from 'react'
import type { MarketLocation, NewPriceReport, PriceReport } from '../domain/types'

export interface ReportsState {
  status: 'loading' | 'error' | 'ready'
  reports: PriceReport[]
  locations: MarketLocation[]
  /** Shared clock, so every freshness label on screen agrees. */
  now: number
  retry: () => void
  submit: (input: NewPriceReport) => Promise<PriceReport>
}

export const ReportsContext = createContext<ReportsState | null>(null)

export function useReports(): ReportsState {
  const value = useContext(ReportsContext)
  if (!value) throw new Error('useReports must be used inside ReportsProvider')
  return value
}
