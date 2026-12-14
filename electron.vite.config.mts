import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

// One alias shared by all three processes: `@shared/*` → src/shared/*.
// Code in src/shared must stay free of Electron and Node-only APIs so it can
// run in main, renderer and Vitest alike.
const alias = { '@shared': resolve(import.meta.dirname, 'src/shared') }

export default defineConfig({
  main: {
    resolve: { alias },
  },
  preload: {
    resolve: { alias },
  },
  renderer: {
    resolve: { alias },
    plugins: [react()],
  },
})
