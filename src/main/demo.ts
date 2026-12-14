import type { Settings } from '@shared/settings'

/** Demo calendars match the files in resources/demo by id. All data there is fictional. */
export const DEMO_CALENDARS: Settings['calendars'] = [
  { id: 'work', name: 'Work', color: '#4f7cff', enabled: true },
  { id: 'personal', name: 'Personal', color: '#2fb47c', enabled: true },
]

/** Applied on every demo launch so screenshots always start from the same state. */
export function applyDemoSettings(settings: Settings): Settings {
  return { ...settings, calendars: DEMO_CALENDARS, keywords: ['shift'] }
}
