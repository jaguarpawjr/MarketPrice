import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createMockReports } from '../src/data/mockReports'
import { HOUR } from '../src/domain/freshness'
import type { MarketLocation, NewPriceReport, PriceReport } from '../src/domain/types'
import { MARKET_LOCATIONS } from '../src/data/marketLocations'

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS markets (
    id TEXT PRIMARY KEY,
    latitude REAL NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude REAL NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    note TEXT,
    osm_ref TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    idempotency_key TEXT UNIQUE,
    commodity_id TEXT NOT NULL,
    market_id TEXT NOT NULL REFERENCES markets (id),
    amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
    unit_id TEXT NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('retail', 'wholesale')),
    observed_at TEXT NOT NULL,
    submitted_at TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('verified', 'pending', 'unverified')),
    contributor_id TEXT NOT NULL,
    contributor_name TEXT NOT NULL,
    notes TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
`

/** Sample prices are dated relative to now, so they are rebuilt before they drift out of date. */
const SAMPLE_LIFETIME = 6 * HOUR

type Row = Record<string, string | number | null>

const toReport = (row: Row) =>
  ({
    id: row.id,
    commodityId: row.commodity_id,
    marketId: row.market_id,
    price: { amountMinor: row.amount_minor, currency: 'GHS' },
    unitId: row.unit_id,
    transactionType: row.transaction_type,
    observedAt: row.observed_at,
    submittedAt: row.submitted_at,
    status: row.status,
    contributor: { id: row.contributor_id, displayName: row.contributor_name },
    ...(row.notes && { notes: row.notes }),
  }) as PriceReport

const sameContent = (a: PriceReport, b: Omit<NewPriceReport, 'idempotencyKey'>) =>
  a.commodityId === b.commodityId &&
  a.marketId === b.marketId &&
  a.unitId === b.unitId &&
  a.transactionType === b.transactionType &&
  a.price.amountMinor === b.price.amountMinor &&
  a.observedAt === b.observedAt &&
  a.notes === b.notes

export type Store = ReturnType<typeof openStore>

/** Opens the SQLite file, creating it with market locations and sample prices if it is new. */
export function openStore(file: string) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000; PRAGMA foreign_keys = ON;')
  db.exec(SCHEMA)

  const addMarket = db.prepare('INSERT OR IGNORE INTO markets (id, latitude, longitude, note, osm_ref) VALUES (?, ?, ?, ?, ?)')
  for (const m of MARKET_LOCATIONS) addMarket.run(m.marketId, m.latitude, m.longitude, m.note ?? null, m.osmRef)

  const insert = db.prepare(
    `INSERT INTO reports (id, idempotency_key, commodity_id, market_id, amount_minor, unit_id, transaction_type,
      observed_at, submitted_at, status, contributor_id, contributor_name, notes, is_sample)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
  const add = (r: PriceReport, key: string | null, isSample: boolean) =>
    insert.run(
      r.id, key, r.commodityId, r.marketId, r.price.amountMinor, r.unitId, r.transactionType,
      r.observedAt, r.submittedAt, r.status, r.contributor.id, r.contributor.displayName, r.notes ?? null, isSample ? 1 : 0,
    )

  /** Replaces only sample rows. Prices that people submitted are never touched. */
  function refreshSamples(now: number) {
    const seeded = db.prepare("SELECT value FROM settings WHERE key = 'samples_at'").get()
    const age = now - Number(seeded?.value ?? 0)
    if (age >= 0 && age < SAMPLE_LIFETIME) return
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec('DELETE FROM reports WHERE is_sample = 1')
      for (const report of createMockReports(now)) add(report, null, true)
      db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('samples_at', ?)").run(String(now))
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  const findByKey = (key: string) => {
    const row = db.prepare('SELECT * FROM reports WHERE idempotency_key = ?').get(key)
    return row && toReport(row as Row)
  }

  return {
    listReports(now: number): PriceReport[] {
      refreshSamples(now)
      return db.prepare('SELECT * FROM reports ORDER BY observed_at DESC, submitted_at DESC').all().map((r) => toReport(r as Row))
    },
    listLocations(): MarketLocation[] {
      return db
        .prepare('SELECT id, latitude, longitude, note FROM markets')
        .all()
        .map((m) => ({ marketId: m.id, latitude: m.latitude, longitude: m.longitude, ...(m.note && { note: m.note }) }) as MarketLocation)
    },
    /**
     * Returns null when the key was already used for a different report.
     * A retried request carries the same key, so it returns the first report and adds nothing.
     */
    addReport({ idempotencyKey, ...fields }: NewPriceReport, now: number): { report: PriceReport; created: boolean } | null {
      const existing = findByKey(idempotencyKey)
      if (existing) return sameContent(existing, fields) ? { report: existing, created: false } : null
      const report: PriceReport = {
        ...fields,
        id: crypto.randomUUID(),
        submittedAt: new Date(now).toISOString(),
        status: 'pending',
        contributor: { id: 'guest', displayName: 'Guest' },
      }
      add(report, idempotencyKey, false)
      return { report, created: true }
    },
    close: () => db.close(),
  }
}
