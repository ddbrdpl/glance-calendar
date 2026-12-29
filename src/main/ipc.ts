import { randomUUID } from 'node:crypto'
import { BrowserWindow, ipcMain, type IpcMainInvokeEvent } from 'electron'
import { z } from 'zod'
import type { CalendarState, TestUrlResult } from '@shared/calendarState'
import { IpcChannel, type AppInfo, type SettingsView } from '@shared/ipc-contract'
import { LocalDateSchema } from '@shared/localDateSchema'
import { CalendarInputSchema, CalendarUrlSchema, SettingsPatchSchema } from '@shared/settings'
import type { WindowModeSupport } from '@shared/windowMode'
import type { AutoLaunch } from './autoLaunch'
import type { CalendarService } from './calendar/calendarService'
import { FetchError, fetchIcs, maskCalendarUrl, type FetchFn } from './calendar/fetcher'
import { expandCalendar, parseCalendar } from './calendar/icsParser'
import type { RefreshScheduler } from './calendar/scheduler'
import type { Localization } from './localization'
import { logger } from './logger'
import type { SecretStore } from './settings/secretStore'
import type { SettingsStore } from './settings/settingsStore'
import { openSettingsWindow } from './windows/settingsWindow'

export interface IpcDeps {
  appInfo: AppInfo
  settings: SettingsStore
  secrets: SecretStore
  calendars: CalendarService
  scheduler: RefreshScheduler
  fetchFn: FetchFn
  windowModes: WindowModeSupport
  autoLaunch: AutoLaunch
  localization: Localization
}

/**
 * Registers a handler that treats the renderer as untrusted:
 * - only our own windows may call it;
 * - the argument is validated with zod before the handler sees it;
 * - errors are replaced with a generic message, so nothing internal (or a URL)
 *   leaks back across the bridge. Details go to the redacting logger.
 */
function handle<S extends z.ZodType, R>(
  channel: string,
  schema: S,
  handler: (input: z.infer<S>) => Promise<R> | R,
): void {
  ipcMain.handle(channel, async (event: IpcMainInvokeEvent, raw: unknown) => {
    if (!BrowserWindow.fromWebContents(event.sender)) throw new Error('forbidden')
    const parsed = schema.safeParse(raw)
    if (!parsed.success) throw new Error('invalid-input')
    try {
      return await handler(parsed.data)
    } catch (error) {
      logger.error(`IPC ${channel} failed:`, error)
      // No `cause` on purpose: the original error may quote internals or a URL.
      // eslint-disable-next-line preserve-caught-error
      throw new Error('internal-error')
    }
  })
}

export function registerIpc(deps: IpcDeps): void {
  const { settings, secrets, calendars, scheduler } = deps

  const settingsView = async (): Promise<SettingsView> => {
    const current = settings.get()
    const maskedUrls: Record<string, string> = {}
    for (const calendar of current.calendars) {
      const url = await secrets.get(calendar.id)
      if (url) maskedUrls[calendar.id] = maskCalendarUrl(url)
    }
    return {
      settings: current,
      maskedUrls,
      secretProtection: await secrets.protection(),
      windowModes: deps.windowModes,
      autoLaunch: await deps.autoLaunch.status(),
    }
  }

  handle(IpcChannel.GetAppInfo, z.undefined(), () => deps.appInfo)
  handle(IpcChannel.GetSettings, z.undefined(), settingsView)

  handle(IpcChannel.UpdateSettings, SettingsPatchSchema, async (patch) => {
    const before = settings.get().refreshMinutes
    // zod's partial() types absent keys as `undefined`; drop them so they don't overwrite values.
    const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined))
    await settings.update((s) => ({ ...s, ...defined }))
    if (settings.get().refreshMinutes !== before) scheduler.reschedule()
    return settingsView()
  })

  handle(IpcChannel.SaveCalendar, CalendarInputSchema, async (input) => {
    if (deps.appInfo.isDemo && input.url) throw new Error('demo mode: calendars are read-only')
    const id = input.id ?? randomUUID()
    const exists = settings.get().calendars.some((c) => c.id === id)
    if (!exists && input.id) throw new Error('unknown calendar')
    if (!exists && !input.url) throw new Error('url required for a new calendar')

    if (input.url) await secrets.set(id, input.url)
    await settings.update((s) => {
      const entry = { id, name: input.name, color: input.color, enabled: input.enabled }
      return {
        ...s,
        calendars: exists
          ? s.calendars.map((c) => (c.id === id ? entry : c))
          : [...s.calendars, entry],
      }
    })
    if (input.url || !exists) void calendars.refreshCalendar(id)
    else calendars.rebuild()
    return id
  })

  handle(IpcChannel.RemoveCalendar, z.string().min(1), async (id) => {
    await settings.update((s) => ({ ...s, calendars: s.calendars.filter((c) => c.id !== id) }))
    await secrets.delete(id)
    await calendars.forget(id)
  })

  handle(IpcChannel.TestCalendarUrl, CalendarUrlSchema, async (url): Promise<TestUrlResult> => {
    try {
      const ics = await fetchIcs(url, { fetchFn: deps.fetchFn })
      const now = Date.now()
      const window = { start: now - 365 * 86_400_000, end: now + 365 * 86_400_000 }
      const { events } = expandCalendar(parseCalendar(ics), { calendarId: 'test', window })
      return { ok: true, eventCount: events.length }
    } catch (error) {
      return { ok: false, error: error instanceof FetchError ? error.kind : 'network' }
    }
  })

  handle(IpcChannel.GetCalendarState, z.undefined(), () => calendars.getState())
  handle(IpcChannel.GetDay, LocalDateSchema, (day) => calendars.getDay(day))
  handle(IpcChannel.RefreshCalendars, z.undefined(), () => scheduler.runNow())
  handle(IpcChannel.OpenSettings, z.undefined(), () => {
    openSettingsWindow(deps.localization)
  })
  handle(IpcChannel.SetAutoLaunch, z.boolean(), async (enabled) => {
    await deps.autoLaunch.set(enabled)
    return settingsView()
  })

  // Push every change to all open windows (widget and settings stay in sync).
  const broadcast = (channel: IpcChannel, payload: unknown) => {
    for (const window of BrowserWindow.getAllWindows()) window.webContents.send(channel, payload)
  }
  calendars.onChange((state: CalendarState) => broadcast(IpcChannel.CalendarStateChanged, state))
  // Toggled from the tray: an open settings window re-reads its view on this push.
  deps.autoLaunch.onChange(() => broadcast(IpcChannel.SettingsChanged, settings.get()))
  let lastCalendars = JSON.stringify(settings.get().calendars)
  settings.onChange((next) => {
    broadcast(IpcChannel.SettingsChanged, next)
    // Names, colors and enabled flags are part of the state; re-parse only when they change
    // (not, for example, on every saved window position).
    const current = JSON.stringify(next.calendars)
    if (current !== lastCalendars) {
      lastCalendars = current
      calendars.rebuild()
    }
  })
}
