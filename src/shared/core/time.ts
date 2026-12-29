import type { CalendarEvent, Interval, LocalDate } from './types'

const pad = (n: number): string => String(n).padStart(2, '0')

/** The local calendar date of an instant. */
export function toLocalDate(instant: number | Date): LocalDate {
  const d = new Date(instant)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Local midnight at the start of `date`, as epoch ms. */
export function localMidnight(date: LocalDate): number {
  const [y, m, d] = date.split('-').map(Number)
  if (y === undefined || m === undefined || d === undefined) {
    throw new Error(`Invalid local date: ${date}`)
  }
  return new Date(y, m - 1, d).getTime()
}

/**
 * Adds whole calendar days. Works through the Date constructor rather than
 * adding 24 h, because a day is 23 or 25 hours long on DST transitions.
 */
export function addDays(date: LocalDate, days: number): LocalDate {
  const midnight = new Date(localMidnight(date))
  midnight.setDate(midnight.getDate() + days)
  return toLocalDate(midnight)
}

/** The interval covered by a local calendar day. */
export function dayInterval(date: LocalDate): Interval {
  return { start: localMidnight(date), end: localMidnight(addDays(date, 1)) }
}

/** From local midnight on the 1st of the current month up to `now`. */
export function monthToDate(now: number): Interval {
  return { start: localMidnight(`${toLocalDate(now).slice(0, 7)}-01`), end: now }
}

/** The interval an event occupies in the current local time zone. */
export function eventInterval(event: CalendarEvent): Interval {
  const { timing } = event
  if (timing.kind === 'timed') return { start: timing.start, end: timing.end }
  return { start: localMidnight(timing.startDate), end: localMidnight(timing.endDate) }
}

/** True when two half-open intervals share at least one instant. */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end
}

export interface DurationParts {
  days: number
  hours: number
  minutes: number
}

/**
 * Splits a duration into days, hours and minutes for a countdown.
 * Minutes are rounded up, so "starts in 0 min" only appears at the very start.
 */
export function splitDuration(ms: number): DurationParts {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60_000))
  return {
    days: Math.floor(totalMinutes / 1440),
    hours: Math.floor((totalMinutes % 1440) / 60),
    minutes: totalMinutes % 60,
  }
}
