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

/** Add ?mock=empty or ?mock=error to any URL to preview those states. */
export function repositoryFor(search: string): PriceReportRepository {
  const state = new URLSearchParams(search).get('mock')
  if (state === 'empty') return { ...httpRepository, listReports: async () => [] }
  if (state === 'error') {
    return { ...httpRepository, listReports: () => Promise.reject(new Error('Simulated failure')) }
  }
  return httpRepository
}
