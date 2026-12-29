import { dayInterval, splitDuration } from '@shared/core/time'
import type { CalendarEvent, Interval, LocalDate } from '@shared/core/types'

/**
 * Locale-aware formatting for the widget (and the tray tooltip), built on the Intl APIs available in both Chromium and Node:
 * times, dates and durations come out right for en/ru/cs without any
 * hand-written patterns. Functions return structured values where the wording
 * ("until", "in", "All day") is UI text that the i18n layer will translate.
 */

const timeFormat = (locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })

export function formatTime(instant: number, locale: string): string {
  return timeFormat(locale).format(instant)
}

/**
 * "7:00–17:00". Built from two formatted times rather than Intl's formatRange,
 * which pads hours differently from format() in some locales (ru: "07:00–17:00"
 * next to "6:00"), so times would look inconsistent within one list.
 */
export function formatTimeRange(range: Interval, locale: string): string {
  return `${formatTime(range.start, locale)}–${formatTime(range.end, locale)}`
}

export function formatHeaderDate(now: number, locale: string): { weekday: string; date: string } {
  return {
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(now),
    date: new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now),
  }
}

/** "yesterday" / "in 3 days", in the words of the language (ru also has "послезавтра"). */
export function formatRelativeDay(days: number, locale: string): string {
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day')
}

/**
 * How an event's time reads inside one day's list. An overnight event shows
 * "from 22:00" on its first day and "until 06:00" on the next one.
 */
export type EventTimeLabel =
  | { kind: 'allDay' }
  | { kind: 'range'; text: string }
  | { kind: 'from'; time: string }
  | { kind: 'until'; time: string }

export function eventTimeLabel(
  event: CalendarEvent,
  day: LocalDate,
  locale: string,
): EventTimeLabel {
  if (event.timing.kind === 'allDay') return { kind: 'allDay' }
  const { start, end } = event.timing
  const range = dayInterval(day)
  const startsToday = start >= range.start
  const endsToday = end <= range.end
  if (startsToday && endsToday)
    return { kind: 'range', text: formatTimeRange(event.timing, locale) }
  if (startsToday) return { kind: 'from', time: formatTime(start, locale) }
  if (endsToday) return { kind: 'until', time: formatTime(end, locale) }
  return { kind: 'allDay' }
}

/** "1 h 5 min" / "2 days, 3 hr". Below one minute → null, which the UI shows as "now". */
export function formatCountdown(ms: number, locale: string): string | null {
  const { days, hours, minutes } = splitDuration(ms)
  if (days === 0 && hours === 0 && minutes === 0) return null
  // Past one day, minutes are noise.
  const parts = days > 0 ? { days, hours } : { hours, minutes }
  return new Intl.DurationFormat(locale, { style: days > 0 ? 'short' : 'narrow' }).format(parts)
}

/**
 * "62 ч 30 мин" / "62h 30m". Hours are not split into days: a month of work is "160 h".
 * Started minutes do not count. Below one minute → null.
 */
export function formatHours(ms: number, locale: string): string | null {
  const total = Math.floor(ms / 60_000)
  if (total <= 0) return null
  const parts = { hours: Math.floor(total / 60), minutes: total % 60 }
  // The narrow Czech form abbreviates minutes to "m", which reads as metres.
  const style = locale.startsWith('cs') ? 'short' : 'narrow'
  return new Intl.DurationFormat(locale, { style }).format(parts)
}

/** "1 December" / "1 декабря". */
export function formatDayMonth(instant: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(instant)
}

/** Same day → time only; otherwise a short date and time. */
export function formatUpdatedAt(instant: number, now: number, locale: string): string {
  const sameDay = new Date(instant).toDateString() === new Date(now).toDateString()
  return sameDay
    ? formatTime(instant, locale)
    : new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(instant)
}

/** "Mon 09:15" for the next event when it is not today. */
export function formatWeekdayTime(instant: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(instant)
}
