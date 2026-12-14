import type { GlanceApi } from '@shared/ipc-contract'

declare global {
  interface Window {
    api: GlanceApi
  }
}
