/**
 * The single source of truth for main ↔ renderer communication.
 *
 * - `IpcChannel` lists every channel name, so main and preload never use string literals.
 * - `GlanceApi` is the exact surface the preload script exposes on `window.api`.
 *
 * Calendar URLs travel renderer → main only (when the user pastes one). Main never
 * sends a URL back; the renderer sees a masked form such as `calendar.google.com/…`.
 *
 * Nothing in this file may import Electron or Node: it is compiled for the renderer too.
 */
import type { CalendarState, SecretProtection, TestUrlResult } from './calendarState'
import type { CalendarEvent, LocalDate } from './core/types'
import type { CalendarInput, Settings, SettingsPatch } from './settings'
import type { WindowModeSupport } from './windowMode'

export const IpcChannel = {
  GetAppInfo: 'app:get-info',
  GetSettings: 'settings:get',
  UpdateSettings: 'settings:update',
  SaveCalendar: 'calendars:save',
  RemoveCalendar: 'calendars:remove',
  TestCalendarUrl: 'calendars:test-url',
  GetCalendarState: 'calendar:get-state',
  GetDay: 'calendar:get-day',
  RefreshCalendars: 'calendar:refresh',
  OpenSettings: 'window:open-settings',
  SetAutoLaunch: 'app:set-auto-launch',
  /** main → renderer pushes. */
  CalendarStateChanged: 'calendar:state-changed',
  SettingsChanged: 'settings:changed',
} as const

export type IpcChannel = (typeof IpcChannel)[keyof typeof IpcChannel]

export interface AppInfo {
  version: string
  platform: string
  /** True when started with `--demo`: bundled demo calendars, isolated user data, no network. */
  isDemo: boolean
}

/** Start at login, as the operating system reports it. Not supported in dev and demo mode. */
export interface AutoLaunchStatus {
  supported: boolean
  enabled: boolean
}

export interface SettingsView {
  settings: Settings
  /** calendarId → masked URL, e.g. `calendar.google.com/…`. */
  maskedUrls: Record<string, string>
  secretProtection: SecretProtection
  windowModes: WindowModeSupport
  autoLaunch: AutoLaunchStatus
}

export interface GlanceApi {
  getAppInfo(): Promise<AppInfo>
  getSettings(): Promise<SettingsView>
  updateSettings(patch: SettingsPatch): Promise<SettingsView>
  /** Adds or edits a calendar. Returns its id. */
  saveCalendar(input: CalendarInput): Promise<string>
  removeCalendar(id: string): Promise<void>
  testCalendarUrl(url: string): Promise<TestUrlResult>
  getCalendarState(): Promise<CalendarState>
  /** Events of any local day, however far from today. Reads loaded data; never downloads. */
  getDay(day: LocalDate): Promise<CalendarEvent[]>
  refreshCalendars(): Promise<void>
  openSettings(): Promise<void>
  setAutoLaunch(enabled: boolean): Promise<SettingsView>
  /** Subscribes to state pushes; returns an unsubscribe function. */
  onCalendarState(listener: (state: CalendarState) => void): () => void
  /** Subscribes to settings changes (made in any window); returns an unsubscribe function. */
  onSettings(listener: (settings: Settings) => void): () => void
}
