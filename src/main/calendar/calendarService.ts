import type { CalendarState, CalendarStatus, FetchErrorKind } from '@shared/calendarState'
import { addDays, dayInterval, toLocalDate } from '@shared/core/time'
import type { CalendarEvent } from '@shared/core/types'
import type { CalendarConfig } from '@shared/settings'
import { logger } from '../logger'
import type { SettingsStore } from '../settings/settingsStore'
import type { CacheStore } from './cacheStore'
import { FetchError } from './fetcher'
import { parseIcs } from './icsParser'
import type { IcsSource } from './sources'

export interface CalendarServiceDeps {
  settings: SettingsStore
  cache: CacheStore
  source: IcsSource
  now?: () => number
}

/** How far around today occurrences are expanded. Enough for "next event" a couple of weeks out. */
const DAYS_BACK = 1
const DAYS_AHEAD = 15

interface Loaded {
  lastSuccessAt?: number
  error?: FetchErrorKind
  ics?: string
}

type Listener = (state: CalendarState) => void

/**
 * Owns calendar data: downloads feeds, keeps the last good copy of each one,
 * and turns them into the `CalendarState` the widget renders.
 *
 * Calendars are independent: one failing feed never hides the others, and a
 * failed refresh keeps showing that calendar's cached data, flagged as offline.
 */
export class CalendarService {
  private readonly loaded = new Map<string, Loaded>()
  private readonly listeners = new Set<Listener>()
  private refreshing = false
  private state: CalendarState = { events: [], calendars: [], refreshing: false, offline: false }
  private readonly now: () => number

  constructor(private readonly deps: CalendarServiceDeps) {
    this.now = deps.now ?? Date.now
  }

  /** Loads cached feeds from disk so the widget has data before the first download. */
  async init(): Promise<void> {
    await Promise.all(
      this.enabledCalendars().map(async (calendar) => {
        const entry = await this.deps.cache.read(calendar.id)
        if (entry) this.loaded.set(calendar.id, { lastSuccessAt: entry.fetchedAt, ics: entry.ics })
      }),
    )
    this.rebuild()
  }

  /** Downloads every enabled calendar. Resolves to true if all of them succeeded. */
  async refresh(): Promise<boolean> {
    this.refreshing = true
    this.rebuild()
    const results = await Promise.all(this.enabledCalendars().map((c) => this.refreshOne(c)))
    this.refreshing = false
    this.rebuild()
    return results.every(Boolean)
  }

  /** Downloads a single calendar, e.g. right after the user added it. */
  async refreshCalendar(id: string): Promise<void> {
    const calendar = this.enabledCalendars().find((c) => c.id === id)
    if (!calendar) return
    await this.refreshOne(calendar)
    this.rebuild()
  }

  async forget(id: string): Promise<void> {
    this.loaded.delete(id)
    await this.deps.cache.delete(id)
    this.rebuild()
  }

  getState(): CalendarState {
    return this.state
  }

  onChange(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Recomputes the state from what is loaded, e.g. after a calendar was renamed. */
  rebuild(): void {
    const today = toLocalDate(this.now())
    const window = {
      start: dayInterval(addDays(today, -DAYS_BACK)).start,
      end: dayInterval(addDays(today, DAYS_AHEAD)).end,
    }

    const events: CalendarEvent[] = []
    const calendars: CalendarStatus[] = []
    for (const calendar of this.enabledCalendars()) {
      const loaded = this.loaded.get(calendar.id) ?? {}
      if (loaded.ics) {
        const parsed = parseIcs(loaded.ics, { calendarId: calendar.id, window })
        if (parsed.skipped > 0) logger.warn(`Skipped ${parsed.skipped} unreadable events`)
        events.push(...parsed.events)
      }
      calendars.push({
        id: calendar.id,
        name: calendar.name,
        color: calendar.color,
        ...(loaded.lastSuccessAt !== undefined ? { lastSuccessAt: loaded.lastSuccessAt } : {}),
        ...(loaded.error ? { error: loaded.error } : {}),
      })
    }

    this.state = {
      events,
      calendars,
      refreshing: this.refreshing,
      offline: calendars.some((c) => c.error !== undefined && c.lastSuccessAt !== undefined),
    }
    for (const listener of this.listeners) listener(this.state)
  }

  private enabledCalendars(): CalendarConfig[] {
    return this.deps.settings.get().calendars.filter((c) => c.enabled)
  }

  private async refreshOne(calendar: CalendarConfig): Promise<boolean> {
    const previous = this.loaded.get(calendar.id) ?? {}
    try {
      const ics = await this.deps.source(calendar)
      const fetchedAt = this.now()
      this.loaded.set(calendar.id, { ics, lastSuccessAt: fetchedAt })
      await this.deps.cache.write(calendar.id, { ics, fetchedAt })
      return true
    } catch (error) {
      const kind: FetchErrorKind = error instanceof FetchError ? error.kind : 'network'
      logger.warn(`Refresh failed for calendar ${calendar.id}:`, error)
      // Keep the previous data; only record the error.
      this.loaded.set(calendar.id, { ...previous, error: kind })
      return false
    }
  }
}
