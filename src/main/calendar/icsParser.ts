import ical, { type EventInstance, type ParameterValue, type VEvent } from 'node-ical'
import { addDays, toLocalDate } from '@shared/core/time'
import type { CalendarEvent, EventTiming, Interval } from '@shared/core/types'

/** A parsed feed. Opaque outside this file, so nothing else depends on node-ical's data model. */
export interface ParsedCalendar {
  readonly components: readonly VEvent[]
}

export interface ExpandOptions {
  calendarId: string
  /** Only occurrences overlapping this window are returned. */
  window: Interval
}

export interface ExpandResult {
  events: CalendarEvent[]
  /** VEVENTs that could not be read (malformed rule, missing dates…). */
  skipped: number
}

/** node-ical returns either a plain string or `{ val, params }` for text properties. */
function textOf(value: ParameterValue | undefined): string | undefined {
  if (value === undefined) return undefined
  const text = typeof value === 'string' ? value : value.val
  return text.trim() || undefined
}

function isVEvent(component: unknown): component is VEvent {
  return (
    typeof component === 'object' &&
    component !== null &&
    (component as { type?: unknown }).type === 'VEVENT'
  )
}

/**
 * node-ical gives all-day dates as local midnight. We convert them straight
 * back to a calendar date so they are never treated as instants again.
 */
function timingOf(instance: EventInstance): EventTiming {
  if (instance.isFullDay) {
    const startDate = toLocalDate(instance.start)
    const endDate = toLocalDate(instance.end)
    // A malformed all-day event may end on the day it starts; treat it as one day.
    return endDate > startDate
      ? { kind: 'allDay', startDate, endDate }
      : { kind: 'allDay', startDate, endDate: addDays(startDate, 1) }
  }
  const start = instance.start.getTime()
  return { kind: 'timed', start, end: Math.max(start, instance.end.getTime()) }
}

export const systemTimeZone = (): string => new Intl.DateTimeFormat().resolvedOptions().timeZone

/**
 * Reads iCalendar text. This is the slow step (about 100 ms for a large feed), so
 * callers keep the result and expand it as often as they like.
 *
 * All-day and floating times are fixed to the system time zone here, so parse again when it
 * changes.
 */
export function parseCalendar(text: string): ParsedCalendar {
  const parsed = ical.sync.parseICS(text)
  return { components: Object.values(parsed).filter(isVEvent) }
}

/**
 * Turns a parsed feed into a flat list of event occurrences inside `window`. Takes a
 * few milliseconds for any window, however far from today.
 *
 * Recurrence expansion (RRULE, EXDATE, RECURRENCE-ID overrides, DST) is
 * delegated to node-ical's `expandRecurringEvent`. This function only maps its
 * output to our own `CalendarEvent` type.
 */
export function expandCalendar(calendar: ParsedCalendar, options: ExpandOptions): ExpandResult {
  const from = new Date(options.window.start)
  const to = new Date(options.window.end)

  const events: CalendarEvent[] = []
  let skipped = 0

  for (const component of calendar.components) {
    try {
      // expandOngoing: also return events that began before the window but are still running.
      const instances = ical.expandRecurringEvent(component, { from, to, expandOngoing: true })
      for (const instance of instances) {
        if (instance.event.status === 'CANCELLED') continue
        const location = textOf(instance.event.location)
        events.push({
          id: `${options.calendarId}:${component.uid}:${instance.start.toISOString()}`,
          calendarId: options.calendarId,
          title: textOf(instance.summary) ?? '',
          ...(location ? { location } : {}),
          timing: timingOf(instance),
        })
      }
    } catch {
      // One broken event must not hide the rest of the calendar.
      skipped++
    }
  }

  return { events, skipped }
}
