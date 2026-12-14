import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// Calendar logic depends on the local time zone. Pinning it makes the tests
// deterministic on every machine and in CI. Prague has DST, which lets the
// fixtures cover daylight-saving transitions.
process.env.TZ = 'Europe/Prague'

export default defineConfig({
  resolve: {
    alias: { '@shared': resolve(import.meta.dirname, 'src/shared') },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
})
