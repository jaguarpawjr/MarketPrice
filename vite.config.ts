import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

type Api = (req: IncomingMessage, res: ServerResponse) => Promise<void>

/** Runs the backend inside `npm run dev`, so one command starts everything. */
function devApi(): Plugin {
  return {
    name: 'marketprice-api',
    apply: 'serve',
    configureServer(server) {
      let api: Promise<Api> | undefined
      const load = async () => {
        const { openStore } = await server.ssrLoadModule('/server/database.ts')
        const { createApi } = await server.ssrLoadModule('/server/api.ts')
        return createApi(openStore(process.env.MARKETPRICE_DB ?? 'data/marketprice.db')) as Api
      }
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        api ??= load()
        api.then((handle) => handle(req, res)).catch(next)
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  test: { include: ['tests/**/*.test.ts', 'server/**/*.test.ts'] },
})
