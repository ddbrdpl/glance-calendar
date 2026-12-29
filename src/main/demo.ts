import type { Settings } from '@shared/settings'

/** Demo calendars match the files in resources/demo by id. All data there is fictional. */
export const DEMO_CALENDARS: Settings['calendars'] = [
  // Meetings without a keyword of their own still count as work.
  { id: 'work', name: 'Work', color: '#4f7cff', enabled: true, defaultCategoryId: 'work' },
  { id: 'personal', name: 'Personal', color: '#2fb47c', enabled: true },
]

/**
 * One example of every rule: "Work" gets the "Work today" events and a calendar default, the
 * others match titles. Some events (bin day, groceries) stay without a category on purpose.
 */
const DEMO_CATEGORIES: NonNullable<Settings['categories']> = [
  { id: 'work', name: 'Work', color: '#f0883e', keywords: [], inTotals: true },
  {
    id: 'study',
    name: 'Study',
    color: '#d65ca8',
    keywords: ['lecture', 'class', 'study'],
    inTotals: true,
  },
  { id: 'leisure', name: 'Leisure', color: '#8b6cf0', keywords: ['gym', 'run'], inTotals: true },
]

/** Applied on every demo launch so screenshots always start from the same state. */
export function applyDemoSettings(settings: Settings): Settings {
  return {
    ...settings,
    calendars: DEMO_CALENDARS,
    keywords: ['shift'],
    categories: DEMO_CATEGORIES,
    scheduleCategoryId: 'work',
    showHours: true,
  }
}
