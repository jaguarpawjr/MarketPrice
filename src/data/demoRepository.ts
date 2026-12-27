import type { PriceReport } from '../domain/types'
import { MARKET_LOCATIONS } from './marketLocations'
import { createMockReports } from './mockReports'
import type { PriceReportRepository } from './repository'

type SavedReport = PriceReport & { idempotencyKey: string }

const STORAGE_KEY = 'marketprice-demo-reports'

function readSaved(): SavedReport[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

/** For hosts that serve only files. Sample prices ship with the site, and reports stay in this browser. */
export function createDemoRepository(): PriceReportRepository {
  const samples = createMockReports(Date.now())
  let mine = readSaved()

  return {
    listReports: async () => [...samples, ...mine],
    listLocations: async () => MARKET_LOCATIONS,
    submitReport: async (input) => {
      const existing = mine.find((r) => r.idempotencyKey === input.idempotencyKey)
      if (existing) return existing
      const report: SavedReport = {
        ...input,
        id: crypto.randomUUID(),
        submittedAt: new Date().toISOString(),
        status: 'pending',
        contributor: { id: 'guest', displayName: 'Guest' },
      }
      mine = [...mine, report]
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(mine))
      } catch {
        // Storage is off or full. The report still shows until the page is closed.
      }
      return report
    },
  }
}
