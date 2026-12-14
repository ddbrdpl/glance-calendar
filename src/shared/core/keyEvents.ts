import { dayInterval, eventInterval, overlaps } from './time'
import type { CalendarEvent, Interval, LocalDate } from './types'

/**
 * The "key events" summary for one day, e.g. "Work today: 07:00–17:00" or "Day off".
 *
 * - `disabled`: the user has not configured any keywords, so the block is hidden.
 * - `off`: keywords are set but nothing matches that day.
 * - `allDay`: at least one matching all-day event.
 * - `timed`: matching events merged into non-overlapping blocks, e.g. a split
 *   shift 07:00–11:00 and 15:00–19:00 stays two blocks.
 */
export type KeySchedule =
  | { kind: 'disabled' }
  | { kind: 'off' }
  | { kind: 'allDay'; events: CalendarEvent[] }
  | { kind: 'timed'; blocks: Interval[]; events: CalendarEvent[] }

const normalize = (text: string): string => text.normalize('NFKC').toLocaleLowerCase()

/** Cleans user-entered keywords: trims, lower-cases, drops empties and duplicates. */
export function normalizeKeywords(keywords: readonly string[]): string[] {
  return [...new Set(keywords.map((k) => normalize(k.trim())).filter((k) => k.length > 0))]
}

/** Case-insensitive substring match: "смена" matches "Смена (утро)". */
export function matchesKeyword(title: string, normalizedKeywords: readonly string[]): boolean {
  const haystack = normalize(title)
  return normalizedKeywords.some((k) => haystack.includes(k))
}

/** Merges overlapping or touching intervals. Input order does not matter. */
export function mergeIntervals(intervals: readonly Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start)
  const merged: Interval[] = []
  for (const current of sorted) {
    const last = merged.at(-1)
    if (last && current.start <= last.end) {
      last.end = Math.max(last.end, current.end)
    } else {
      merged.push({ ...current })
    }
  }
  return merged
}

/**
 * Which events count for a day. A timed event belongs to the day it *starts*:
 * a night shift Mon 22:00 → Tue 06:00 is "Monday's shift", not Tuesday's,
 * which matches how people talk about shifts. All-day events count on every
 * day they cover.
 */
function belongsToDay(event: CalendarEvent, day: Interval): boolean {
  if (event.timing.kind === 'timed') {
    return event.timing.start >= day.start && event.timing.start < day.end
  }
  return overlaps(eventInterval(event), day)
}

export function selectKeySchedule(
  events: readonly CalendarEvent[],
  keywords: readonly string[],
  day: LocalDate,
): KeySchedule {
  const normalized = normalizeKeywords(keywords)
  if (normalized.length === 0) return { kind: 'disabled' }

  const range = dayInterval(day)
  const matching = events.filter(
    (e) => belongsToDay(e, range) && matchesKeyword(e.title, normalized),
  )
  if (matching.length === 0) return { kind: 'off' }

  const allDay = matching.filter((e) => e.timing.kind === 'allDay')
  if (allDay.length > 0) return { kind: 'allDay', events: allDay }

  return {
    kind: 'timed',
    blocks: mergeIntervals(matching.map(eventInterval)),
    events: [...matching].sort((a, b) => eventInterval(a).start - eventInterval(b).start),
  }
}

/**
 * Adds keywords typed by the user ("смена, shift") to a list. Keeps the user's
 * casing for display but ignores entries that only differ in case.
 */
export function addKeywords(list: readonly string[], input: string): string[] {
  const result = [...list]
  const seen = new Set(normalizeKeywords(list))
  for (const raw of input.split(',')) {
    const keyword = raw.trim()
    const key = normalizeKeywords([keyword])[0]
    if (!key || seen.has(key)) continue
    seen.add(key)
    result.push(keyword)
  }
  return result
}
