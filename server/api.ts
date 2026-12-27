import type { IncomingMessage, ServerResponse } from 'node:http'
import type { NewPriceReport } from '../src/domain/types'
import { validateReport } from '../src/domain/validation'
import { toGhanaInput } from '../src/lib/format'
import type { Store } from './database'

const MAX_BODY_BYTES = 10_000
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: object,
  ) {
    super(message)
  }
}

/** Handles every request under /api/. Prices and locations are public; nothing here identifies a person. */
export function createApi(store: Store, clock: () => number = Date.now) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost')
      const route = `${req.method} ${pathname}`
      if (route === 'GET /api/reports') return send(res, 200, store.listReports(clock()))
      if (route === 'GET /api/markets') return send(res, 200, store.listLocations())
      if (route === 'POST /api/reports') {
        const result = store.addReport(parseReport(await readJson(req), clock()), clock())
        if (!result) throw new HttpError(409, 'This idempotencyKey was used for a different report')
        return send(res, result.created ? 201 : 200, result.report)
      }
      throw new HttpError(404, 'Not found')
    } catch (error) {
      if (error instanceof HttpError) return send(res, error.status, { error: error.message, fields: error.fields })
      console.error(error)
      send(res, 500, { error: 'Something went wrong' })
    }
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  // Other websites cannot send this content type without permission, which this server never gives.
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Send JSON')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'Request is too large')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'Request is not valid JSON')
  }
}

/** Applies the same rules as the form, using the server's clock. Never trusts what the browser checked. */
export function parseReport(body: unknown, now: number): NewPriceReport {
  const input = (typeof body === 'object' && body ? body : {}) as Record<string, unknown>
  const text = (key: string) => (typeof input[key] === 'string' ? input[key] : '')
  const price = input.price as { amountMinor?: unknown; currency?: unknown } | null | undefined
  const amount = price?.amountMinor
  const observed = Date.parse(text('observedAt'))

  if (!UUID.test(text('idempotencyKey'))) throw new HttpError(422, 'A valid idempotencyKey is required')
  if (price?.currency !== 'GHS' || typeof amount !== 'number' || !Number.isSafeInteger(amount)) {
    throw new HttpError(422, 'Price must be a whole number of pesewas in GHS')
  }
  const result = validateReport(
    {
      commodityId: text('commodityId'),
      marketId: text('marketId'),
      unitId: text('unitId'),
      transactionType: text('transactionType'),
      price: (amount / 100).toFixed(2),
      observedAt: Number.isNaN(observed) ? '' : toGhanaInput(observed),
      notes: text('notes'),
    },
    now,
  )
  if (!result.ok) throw new HttpError(422, 'Check the report', result.errors)
  return { ...result.report, idempotencyKey: text('idempotencyKey').toLowerCase() }
}
