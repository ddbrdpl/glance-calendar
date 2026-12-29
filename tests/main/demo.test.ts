import { describe, expect, it } from 'vitest'
import { expandCalendar, parseCalendar } from '../../src/main/calendar/icsParser'
import { applyDemoSettings } from '../../src/main/demo'
import { buildAgenda } from '../../src/shared/core/agenda'
import { buildCategoryRules, categorize } from '../../src/shared/core/categories'
import { sumHours } from '../../src/shared/core/hours'
import { selectKeySchedule } from '../../src/shared/core/keyEvents'
import { addDays, dayInterval, monthToDate, toLocalDate } from '../../src/shared/core/time'
import type { Interval } from '../../src/shared/core/types'
import { DEFAULT_SETTINGS, SettingsSchema } from '../../src/shared/settings'
import { readDemo } from '../helpers'

const settings = applyDemoSettings(DEFAULT_SETTINGS)
const rules = buildCategoryRules(settings)
const expandDemo = (id: 'work' | 'personal', window: Interval) =>
  expandCalendar(parseCalendar(readDemo(`${id}.ics`)), { calendarId: id, window }).events

describe('demo calendars', () => {
  // The demo must never go stale: check the four weeks starting today, whatever "today" is.
  const today = toLocalDate(Date.now())
  const demoWindow = { start: dayInterval(today).start, end: dayInterval(addDays(today, 28)).end }
  const events = [...expandDemo('work', demoWindow), ...expandDemo('personal', demoWindow)]
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i))

  it('has events every day', () => {
    for (const day of days) {
      const noon = dayInterval(day).start + 12 * 3_600_000
      expect(buildAgenda(events, noon).today.length, day).toBeGreaterThan(0)
    }
  })

  it('shows both work days and days off for the "shift" keyword', () => {
    const kinds = new Set(days.map((day) => selectKeySchedule(events, ['shift'], day).kind))
    expect(kinds).toEqual(new Set(['timed', 'off']))
  })

  it('has events of every category, and some without one, in any four weeks', () => {
    const found = new Set(events.map((e) => categorize(e, rules)))
    expect(found).toEqual(new Set(['work', 'study', 'leisure', null]))
  })

  it('shows hours for every category in the middle of any month of the year', () => {
    const year = Number(today.slice(0, 4)) + 1
    for (let month = 0; month < 12; month++) {
      const range = monthToDate(new Date(year, month, 15, 12).getTime())
      const all = [...expandDemo('work', range), ...expandDemo('personal', range)]
      const totals = sumHours(all, rules, range).map((h) => h.categoryId)
      expect(totals, String(month + 1)).toEqual(['work', 'study', 'leisure'])
    }
  })

  it('is valid as settings', () => {
    expect(SettingsSchema.parse(settings)).toEqual(settings)
  })
})
