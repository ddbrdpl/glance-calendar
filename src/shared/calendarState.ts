import type { CalendarEvent } from './core/types'

/** Why a refresh failed. Deliberately coarse: messages must never contain the URL. */
export type FetchErrorKind = 'network' | 'timeout' | 'http' | 'not-ics' | 'too-large' | 'no-url'

export interface CalendarStatus {
  id: string
  name: string
  color: string
  /** Epoch ms of the last successful download; undefined if never loaded. */
  lastSuccessAt?: number
  /** Set when the most recent attempt failed; cached data (if any) is still shown. */
  error?: FetchErrorKind
}

/** Everything the widget needs, pushed from main to the renderer after every change. */
export interface CalendarState {
  events: CalendarEvent[]
  calendars: CalendarStatus[]
  refreshing: boolean
  /** True when at least one calendar is showing cached data because its last refresh failed. */
  offline: boolean
}

/**
 * How well calendar links are protected at rest.
 * - `os`: encrypted with a key from the OS keychain (DPAPI, Keychain, libsecret/KWallet).
 * - `basic_text`: Linux without a keyring; Electron uses a hard-coded key, so this is effectively plain text.
 * - `unavailable`: encryption is not available at all; links are stored as plain text.
 */
export type SecretProtection = 'os' | 'basic_text' | 'unavailable'

export type TestUrlResult = { ok: true; eventCount: number } | { ok: false; error: FetchErrorKind }
