import type { NewPriceReport, PriceReport } from '../domain/types'
import { createMockReports } from './mockReports'
import type { PriceReportRepository } from './repository'

const LATENCY_MS = 350
const wait = () => new Promise((resolve) => setTimeout(resolve, LATENCY_MS))

export type MockScenario = 'normal' | 'empty' | 'error'

/**
 * In-memory stand-in for an API. Submissions live in this browser tab only and
 * are gone after a reload. `scenario` lets reviewers see empty and error states.
 */
export function createMockRepository(scenario: MockScenario = 'normal'): PriceReportRepository {
  let reports: PriceReport[] | null = null
  const byIdempotencyKey = new Map<string, PriceReport>()

  const load = () => (reports ??= scenario === 'empty' ? [] : createMockReports(Date.now()))

  return {
    async listReports() {
      await wait()
      if (scenario === 'error') throw new Error('Mock repository: simulated failure')
      return [...load()]
    },
    async submitReport(input: NewPriceReport) {
      await wait()
      if (scenario === 'error') throw new Error('Mock repository: simulated failure')
      const { idempotencyKey, ...fields } = input
      const repeated = byIdempotencyKey.get(idempotencyKey)
      if (repeated) return repeated
      const saved: PriceReport = {
        ...fields,
        id: `local-${idempotencyKey}`,
        submittedAt: new Date().toISOString(),
        status: 'pending',
        contributor: { id: 'local-user', displayName: 'You' },
      }
      byIdempotencyKey.set(idempotencyKey, saved)
      reports = [...load(), saved]
      return saved
    },
  }
}

/** Add ?mock=empty or ?mock=error to any URL to preview those states. */
export function scenarioFromUrl(search: string): MockScenario {
  const value = new URLSearchParams(search).get('mock')
  return value === 'empty' || value === 'error' ? value : 'normal'
}
