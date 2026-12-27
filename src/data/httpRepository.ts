import { createDemoRepository } from './demoRepository'
import type { PriceReportRepository } from './repository'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init)
  if (!response.ok) throw new Error(`${init?.method ?? 'GET'} ${path} failed with ${response.status}`)
  return response.json() as Promise<T>
}

/** Talks to the backend in `server/`. */
export const httpRepository: PriceReportRepository = {
  listReports: () => request('/api/reports'),
  listLocations: () => request('/api/markets'),
  submitReport: (input) =>
    request('/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    }),
}

/** True only in `npm run build:demo`, the version for hosts that do not run the backend. */
export const IS_DEMO = import.meta.env.MODE === 'demo'

/** Add ?mock=empty or ?mock=error to any URL to preview those states. */
export function repositoryFor(search: string): PriceReportRepository {
  const repository = IS_DEMO ? createDemoRepository() : httpRepository
  const state = new URLSearchParams(search).get('mock')
  if (state === 'empty') return { ...repository, listReports: async () => [] }
  if (state === 'error') {
    return { ...repository, listReports: () => Promise.reject(new Error('Simulated failure')) }
  }
  return repository
}
