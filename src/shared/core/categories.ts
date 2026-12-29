import { matchesKeyword, normalizeKeywords } from './keyEvents'
import type { CalendarEvent } from './types'

export interface Category {
  id: string
  name: string
  color: string
  /** An event whose title contains one of these belongs to the category. */
  keywords: string[]
  /** Show the category in the monthly hours. */
  inTotals: boolean
}

/** The part of the settings that decides which category an event gets. */
export interface CategorySettings {
  /** In priority order. `null`: never set up, which works like an empty list. */
  categories: readonly Category[] | null
  /** The "Work today" keywords. */
  keywords: readonly string[]
  /** The category that also claims events matching the "Work today" keywords. */
  scheduleCategoryId: string | null
  calendars: readonly { id: string; defaultCategoryId?: string | undefined }[]
}

/** `CategorySettings` prepared for matching many events; made by `buildCategoryRules`. */
export interface CategoryRules {
  /** In priority order, with normalized keywords. */
  categories: readonly { id: string; keywords: readonly string[] }[]
  /** calendarId → categoryId. */
  calendarDefaults: ReadonlyMap<string, string>
}

/**
 * Normalizes the keywords once instead of for every event. References to categories that no
 * longer exist are ignored, so a stale id in the settings can never reach the screen.
 */
export function buildCategoryRules(settings: CategorySettings): CategoryRules {
  const categories = (settings.categories ?? []).map(({ id, keywords }) => ({
    id,
    keywords: normalizeKeywords(
      id === settings.scheduleCategoryId ? [...keywords, ...settings.keywords] : keywords,
    ),
  }))
  const known = new Set(categories.map((c) => c.id))
  const calendarDefaults = new Map<string, string>()
  for (const { id, defaultCategoryId } of settings.calendars) {
    if (defaultCategoryId && known.has(defaultCategoryId)) {
      calendarDefaults.set(id, defaultCategoryId)
    }
  }
  return { categories, calendarDefaults }
}

/**
 * The category of an event, or `null` for "no category". Keywords beat the calendar's default
 * category; among several matching categories the first one in the user's order wins.
 */
export function categorize(event: CalendarEvent, rules: CategoryRules): string | null {
  const byKeyword = rules.categories.find((c) => matchesKeyword(event.title, c.keywords))
  return byKeyword?.id ?? rules.calendarDefaults.get(event.calendarId) ?? null
}
