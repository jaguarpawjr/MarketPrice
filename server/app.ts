import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { createApi } from './api'
import { openStore } from './database'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

/** The built site and its API on one address. */
export function createApp({ database, site }: { database: string; site: string }) {
  const store = openStore(database)
  const api = createApi(store)
  const root = resolve(site)

  const server = createServer((req, res) => {
    const path = decode(req.url ?? '/')
    if (path?.startsWith('/api/')) return void api(req, res)
    if (path === null) return void res.writeHead(400).end()
    if (req.method !== 'GET' && req.method !== 'HEAD') return void res.writeHead(405).end()

    const asked = resolve(join(root, path))
    const isFile = asked.startsWith(root + sep) && existsSync(asked) && statSync(asked).isFile()
    if (!isFile && extname(path)) return void res.writeHead(404).end()
    // Any other address is a page of the app, which reads the address itself.
    const file = isFile ? asked : join(root, 'index.html')
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'x-content-type-options': 'nosniff',
    })
    if (req.method === 'HEAD') return void res.end()
    createReadStream(file).on('error', () => res.destroy()).pipe(res)
  })
  server.on('close', store.close)
  return server
}

function decode(url: string): string | null {
  try {
    const path = decodeURIComponent(url.split('?')[0]!)
    return path.includes('\0') ? null : path
  } catch {
    return null
  }
}
