import { defineConfig } from 'vite'

/** Builds the backend. It shares price rules with the site, so both are always checked the same way. */
export default defineConfig({
  publicDir: false,
  build: {
    ssr: true,
    outDir: 'dist-server',
    rolldownOptions: { input: { index: 'server/index.ts', app: 'server/app.ts' } },
  },
})
