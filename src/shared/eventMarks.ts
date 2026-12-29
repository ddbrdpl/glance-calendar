import type { CalendarStatus } from './calendarState'
import { buildCategoryRules, categorize, type CategorySettings } from './core/categories'
import type { CalendarEvent } from './core/types'

/** How an event is colored in the widget. */
export interface EventMarks {
  /** The main color: the category's, or the calendar's while there are no categories. */
  bar: string | null
  /** The calendar's color as a small dot, only where it adds something to the bar. */
  dot: string | null
  /** Names behind the colors, e.g. "Work · Personal", for the tooltip. */
  label: string
}

export type MarkEvent = (event: CalendarEvent) => EventMarks

/**
 * Category and calendar never compete for one spot: the bar always means the category and the
 * dot always means the calendar. An event without a category gets a neutral bar (`null`), as a
 * calendar color there could be mistaken for a category. Without any categories events look
 * as they did before categories existed.
 */
export function createEventMarker(
  settings: CategorySettings,
  calendars: readonly CalendarStatus[],
): MarkEvent {
  const rules = buildCategoryRules(settings)
  const categoryById = new Map(settings.categories?.map((c) => [c.id, c]))
  const calendarById = new Map(calendars.map((c) => [c.id, c]))

  return (event) => {
    const calendar = calendarById.get(event.calendarId)
    const calendarName = calendar?.name ?? ''
    if (categoryById.size === 0) {
      return { bar: calendar?.color ?? null, dot: null, label: calendarName }
    }
    const category = categoryById.get(categorize(event, rules) ?? '')
    return {
      bar: category?.color ?? null,
      dot: calendars.length > 1 ? (calendar?.color ?? null) : null,
      label: [category?.name, calendarName].filter(Boolean).join(' · '),
    }
  }
}
