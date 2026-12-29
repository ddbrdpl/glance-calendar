import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, type Settings } from '../../src/shared/settings'
import { applyCalendarInput, applySettingsPatch } from '../../src/shared/settingsUpdates'
import { createStarterCategories } from '../../src/shared/starterCategories'

const category = (id: string) => ({
  id,
  name: id,
  color: '#112233',
  keywords: [],
  inTotals: true,
})
const calendar = { id: 'cal', name: 'Cal', color: '#445566', enabled: true }
const settings: Settings = {
  ...DEFAULT_SETTINGS,
  theme: 'dark',
  calendars: [{ ...calendar, defaultCategoryId: 'work' }],
  categories: [category('work'), category('study')],
  scheduleCategoryId: 'work',
}

describe('applySettingsPatch', () => {
  it('changes only the fields that were sent', () => {
    const next = applySettingsPatch(settings, { showHours: false, theme: undefined })
    expect(next).toEqual({ ...settings, showHours: false })
  })

  it('forgets a deleted category everywhere', () => {
    const next = applySettingsPatch(settings, { categories: [category('study')] })
    expect(next.scheduleCategoryId).toBeNull()
    expect(next.calendars).toEqual([calendar])
  })

  it('accepts new categories and a link to one of them in a single patch', () => {
    const next = applySettingsPatch(DEFAULT_SETTINGS, {
      categories: [category('new')],
      scheduleCategoryId: 'new',
    })
    expect(next.scheduleCategoryId).toBe('new')
  })
})

describe('applyCalendarInput', () => {
  const input = { name: 'Renamed', color: '#445566', enabled: true }
  const defaultOf = (s: Settings) => s.calendars[0]?.defaultCategoryId

  it('keeps the default category when the form does not mention it', () => {
    const next = applyCalendarInput(settings, 'cal', input)
    expect(next.calendars[0]?.name).toBe('Renamed')
    expect(defaultOf(next)).toBe('work')
  })

  it('changes and clears the default category, and refuses an unknown one', () => {
    const save = (defaultCategoryId: string | null) =>
      defaultOf(applyCalendarInput(settings, 'cal', { ...input, defaultCategoryId }))
    expect(save('study')).toBe('study')
    expect(save(null)).toBeUndefined()
    expect(save('nope')).toBeUndefined()
  })

  it('appends a new calendar', () => {
    const next = applyCalendarInput(settings, 'second', input)
    expect(next.calendars.map((c) => c.id)).toEqual(['cal', 'second'])
  })
})

describe('createStarterCategories', () => {
  it('creates categories without rules, in colors no calendar uses', () => {
    let id = 0
    const starters = createStarterCategories(
      { work: 'Работа', study: 'Учёба', leisure: 'Отдых' },
      ['#4f7cff'],
      () => `id${++id}`,
    )
    const list = Object.values(starters)
    expect(list.map((c) => c.name)).toEqual(['Работа', 'Учёба', 'Отдых'])
    expect(list.every((c) => c.keywords.length === 0)).toBe(true)
    expect(new Set(['#4f7cff', ...list.map((c) => c.color)]).size).toBe(4)
  })
})
