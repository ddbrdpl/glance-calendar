/**
 * The single source of truth for main ↔ renderer communication.
 *
 * - `IpcChannel` lists every channel name, so main and preload never use string literals.
 * - `GlanceApi` is the exact surface the preload script exposes on `window.api`.
 *
 * Nothing in this file may import Electron or Node: it is compiled for the renderer too.
 */

export const IpcChannel = {
  GetAppInfo: 'app:get-info',
} as const

export type IpcChannel = (typeof IpcChannel)[keyof typeof IpcChannel]

export interface AppInfo {
  version: string
  platform: string
  /** True when started with `--demo`: bundled demo calendar, isolated user data, no network. */
  isDemo: boolean
}

export interface GlanceApi {
  getAppInfo(): Promise<AppInfo>
}
