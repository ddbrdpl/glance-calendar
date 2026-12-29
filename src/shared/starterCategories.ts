import type { Category } from './core/categories'
import { pickNextColor } from './palette'

export const STARTER_CATEGORIES = ['work', 'study', 'leisure'] as const
export type StarterCategory = (typeof STARTER_CATEGORIES)[number]

/**
 * The categories offered on first use. They have no keywords; names arrive translated and are
 * ordinary user data from then on. Colors avoid the ones calendars already use.
 */
export function createStarterCategories(
  names: Record<StarterCategory, string>,
  usedColors: readonly string[],
  newId: () => string,
): Record<StarterCategory, Category> {
  const used = [...usedColors]
  const create = (key: StarterCategory): Category => {
    const color = pickNextColor(used)
    used.push(color)
    return { id: newId(), name: names[key], color, keywords: [], inTotals: true }
  }
  return { work: create('work'), study: create('study'), leisure: create('leisure') }
}
