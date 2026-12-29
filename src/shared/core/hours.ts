import { categorize, type CategoryRules } from './categories'
import { mergeIntervals } from './keyEvents'
import type { CalendarEvent, Interval } from './types'

export interface CategoryHours {
  categoryId: string
  /** Total duration in milliseconds, always above zero. */
  ms: number
}

/**
 * How much time each category took within `range`, in the user's category order.
 *
 * - Events are cut at the edges of the range: with `monthToDate(now)` a night shift from the
 *   31st counts from midnight, and the event running now counts up to now.
 * - Overlapping events of one category are merged first, so no minute counts twice.
 *   Categories do not affect each other.
 * - All-day events have no real duration and are skipped. Cancelled ones never get here: the
 *   parser drops them.
 *
 * Durations are differences between instants, so a night when the clocks change is an hour
 * shorter or longer, as in real life.
 */
export function sumHours(
  events: readonly CalendarEvent[],
  rules: CategoryRules,
  range: Interval,
): CategoryHours[] {
  const byCategory = new Map<string, Interval[]>()
  for (const event of events) {
    if (event.timing.kind !== 'timed') continue
    const start = Math.max(event.timing.start, range.start)
    const end = Math.min(event.timing.end, range.end)
    if (start >= end) continue
    const categoryId = categorize(event, rules)
    if (categoryId === null) continue
    const intervals = byCategory.get(categoryId) ?? []
    intervals.push({ start, end })
    byCategory.set(categoryId, intervals)
  }

  return rules.categories.flatMap(({ id }) => {
    const intervals = byCategory.get(id)
    if (!intervals) return []
    const ms = mergeIntervals(intervals).reduce((sum, i) => sum + (i.end - i.start), 0)
    return [{ categoryId: id, ms }]
  })
}
