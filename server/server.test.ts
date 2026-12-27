import { mkdtempSync, rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DAY, HOUR } from '../src/domain/freshness'
import type { MarketLocation, NewPriceReport, PriceReport } from '../src/domain/types'
import { createApp } from './app'
import { openStore } from './database'

const report = (changes: object = {}) => ({
  idempotencyKey: crypto.randomUUID(),
  commodityId: 'tomatoes',
  marketId: 'makola',
  unitId: 'olonka',
  transactionType: 'retail',
  price: { amountMinor: 4850, currency: 'GHS' },
  observedAt: new Date(Date.now() - HOUR).toISOString(),
  ...changes,
})

let server: ReturnType<typeof createApp>
let base: string
beforeEach(async () => {
  server = createApp({ database: ':memory:', site: 'public' })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterEach(() => new Promise((done) => server.close(done)))

const post = (body: unknown, type = 'application/json') =>
  fetch(`${base}/api/reports`, { method: 'POST', headers: { 'content-type': type }, body: JSON.stringify(body) })
const list = async () => (await (await fetch(`${base}/api/reports`)).json()) as PriceReport[]

describe('market locations', () => {
  it('places all five markets in their own city', async () => {
    const places = (await (await fetch(`${base}/api/markets`)).json()) as MarketLocation[]
    const cities = { makola: [5.55, -0.2], kaneshie: [5.55, -0.2], kejetia: [6.69, -1.62], 'kumasi-central': [6.69, -1.62], techiman: [7.59, -1.94] }
    expect(places.map((p) => p.marketId).sort()).toEqual(Object.keys(cities).sort())
    for (const { marketId, latitude, longitude } of places) {
      const [lat, lon] = cities[marketId]
      expect(Math.hypot(latitude - lat!, longitude - lon!), marketId).toBeLessThan(0.06)
    }
  })
})

describe('submitting a report', () => {
  it('saves it, and sets id, status and time itself', async () => {
    const response = await post(report({ id: 'mine', status: 'verified', submittedAt: '2020-01-01T00:00:00Z', notes: ' Firm ' }))
    expect(response.status).toBe(201)
    const saved = (await response.json()) as PriceReport
    expect(saved).toMatchObject({ status: 'pending', notes: 'Firm', price: { amountMinor: 4850, currency: 'GHS' }, contributor: { displayName: 'Guest' } })
    expect(saved.id).not.toBe('mine')
    expect(Math.abs(Date.parse(saved.submittedAt) - Date.now())).toBeLessThan(10_000)
    expect((await list()).find((r) => r.id === saved.id)).toEqual(saved)
  })

  it('adds a retried request once, even when both arrive together', async () => {
    const before = (await list()).length
    const body = report()
    const [a, b] = await Promise.all([post(body), post(body)])
    expect([a.status, b.status].sort()).toEqual([200, 201])
    expect(((await a.json()) as PriceReport).id).toBe(((await b.json()) as PriceReport).id)
    expect(await list()).toHaveLength(before + 1)
  })

  it('refuses a used key that comes with different content', async () => {
    const body = report()
    await post(body)
    expect((await post({ ...body, price: { amountMinor: 9900, currency: 'GHS' } })).status).toBe(409)
  })

  it.each([
    ['unknown market', { marketId: 'nowhere' }],
    ['unit not used for the commodity', { unitId: 'sack' }],
    ['zero price', { price: { amountMinor: 0, currency: 'GHS' } }],
    ['fraction of a pesewa', { price: { amountMinor: 10.5, currency: 'GHS' } }],
    ['another currency', { price: { amountMinor: 100, currency: 'EUR' } }],
    ['missing price', { price: null }],
    ['future time', { observedAt: new Date(Date.now() + DAY).toISOString() }],
    ['old time', { observedAt: new Date(Date.now() - 40 * DAY).toISOString() }],
    ['bad key', { idempotencyKey: 'x' }],
    ['long notes', { notes: 'x'.repeat(281) }],
  ])('refuses %s', async (_, changes) => {
    const before = (await list()).length
    expect((await post(report(changes))).status).toBe(422)
    expect(await list()).toHaveLength(before)
  })

  it('refuses other content types, oversized bodies and non-objects', async () => {
    expect((await post(report(), 'text/plain')).status).toBe(415)
    expect((await post(report({ notes: 'x'.repeat(20_000) }))).status).toBe(413)
    expect((await post(null)).status).toBe(422)
    expect((await fetch(`${base}/api/reports`, { method: 'DELETE' })).status).toBe(404)
  })

  it('stores text that looks like SQL as plain text', async () => {
    const notes = "'); DROP TABLE reports; --"
    expect(((await (await post(report({ notes }))).json()) as PriceReport).notes).toBe(notes)
    expect((await list()).length).toBeGreaterThan(1)
  })
})

it('never serves files from outside the site', async () => {
  for (const path of ['/..%2fpackage.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/%00.js', '/%zz']) {
    const response = await fetch(base + path)
    expect(response.status, path).toBeGreaterThanOrEqual(400)
  }
  expect((await fetch(`${base}/favicon.svg`)).headers.get('content-type')).toBe('image/svg+xml')
})

it('keeps submitted reports after a restart, and refreshes only the sample prices', () => {
  const folder = mkdtempSync(join(tmpdir(), 'marketprice-'))
  try {
    const file = join(folder, 'test.db')
    const now = Date.now()
    let store = openStore(file)
    const samples = store.listReports(now).length
    const saved = store.addReport(report() as NewPriceReport, now)!.report
    store.close()

    store = openStore(file)
    const later = store.listReports(now + 3 * DAY)
    store.close()
    expect(later.find((r) => r.id === saved.id)).toEqual(saved)
    expect(later.length).toBeGreaterThan(samples / 2)
    const newest = Math.max(...later.filter((r) => r.id !== saved.id).map((r) => Date.parse(r.submittedAt)))
    expect(now + 3 * DAY - newest).toBeLessThan(DAY)
  } finally {
    rmSync(folder, { recursive: true })
  }
})
