import { addDays, dayInterval, eventInterval, overlaps, toLocalDate } from './time'
import type { CalendarEvent, LocalDate } from './types'

export type EventStatus = 'past' | 'current' | 'upcoming'

export interface AgendaItem {
  event: CalendarEvent
  status: EventStatus
}

export interface Agenda {
  today: AgendaItem[]
  tomorrow: AgendaItem[]
  /** The first timed event that starts after `now`, or null if none is known. */
  next: CalendarEvent | null
}

export function statusAt(event: CalendarEvent, now: number): EventStatus {
  const { start, end } = eventInterval(event)
  if (end <= now) return 'past'
  if (start <= now) return 'current'
  return 'upcoming'
}

/** All-day events first, then by start time, then alphabetically for a stable order. */
function compareEvents(a: CalendarEvent, b: CalendarEvent): number {
  const allDayA = a.timing.kind === 'allDay' ? 0 : 1
  const allDayB = b.timing.kind === 'allDay' ? 0 : 1
  if (allDayA !== allDayB) return allDayA - allDayB
  const byStart = eventInterval(a).start - eventInterval(b).start
  if (byStart !== 0) return byStart
  return a.title.localeCompare(b.title)
}

/** Events that overlap a local day, sorted for display. */
export function eventsOnDay(events: readonly CalendarEvent[], day: LocalDate): CalendarEvent[] {
  const range = dayInterval(day)
  return events.filter((e) => overlaps(eventInterval(e), range)).sort(compareEvents)
}

export function findNextEvent(events: readonly CalendarEvent[], now: number): CalendarEvent | null {
  let next: CalendarEvent | null = null
  for (const event of events) {
    // All-day events have no meaningful start time to count down to.
    if (event.timing.kind !== 'timed' || event.timing.start <= now) continue
    if (!next || compareEvents(event, next) < 0) next = event
  }
  return next
}

/** One day's list: its events with their status at `now`. */
export function buildDay(
  events: readonly CalendarEvent[],
  day: LocalDate,
  now: number,
): AgendaItem[] {
  return eventsOnDay(events, day).map((event) => ({ event, status: statusAt(event, now) }))
}

/**
 * Everything the widget shows for today, computed from a flat list of events and the
 * current time. Pure: the caller passes `now`, which keeps it trivial to test.
 */
export function buildAgenda(events: readonly CalendarEvent[], now: number): Agenda {
  const today = toLocalDate(now)
  return {
    today: buildDay(events, today, now),
    tomorrow: buildDay(events, addDays(today, 1), now),
    next: findNextEvent(events, now),
  }
}
