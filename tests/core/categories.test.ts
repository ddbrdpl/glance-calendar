import { describe, expect, it } from 'vitest'
import {
  buildCategoryRules,
  categorize,
  type Category,
  type CategorySettings,
} from '../../src/shared/core/categories'
import { timed } from '../helpers'

const category = (id: string, ...keywords: string[]): Category => ({
  id,
  name: id,
  color: '#112233',
  keywords,
  inTotals: true,
})

const settings = (overrides: Partial<CategorySettings>): CategorySettings => ({
  categories: [],
  keywords: [],
  scheduleCategoryId: null,
  calendars: [],
  ...overrides,
})

/** Events made by `timed` belong to the calendar "test". */
const categoryOf = (title: string, overrides: Partial<CategorySettings>) =>
  categorize(
    timed(title, '2026-12-01T09:00', '2026-12-01T10:00'),
    buildCategoryRules(settings(overrides)),
  )

describe('categorize', () => {
  const categories = [category('work', 'смена'), category('study', 'Lecture', 'смена')]

  it('matches keywords in the title, ignoring case', () => {
    expect(categoryOf('СМЕНА (утро)', { categories })).toBe('work')
    expect(categoryOf('Algorithms lecture', { categories })).toBe('study')
  })

  it('gives the first matching category in the order of the list', () => {
    expect(categoryOf('Смена', { categories })).toBe('work')
    expect(categoryOf('Смена', { categories: [...categories].reverse() })).toBe('study')
  })

  it('uses the calendar default only when no keyword matches', () => {
    const calendars = [{ id: 'test', defaultCategoryId: 'work' }]
    expect(categoryOf('Lecture', { categories, calendars })).toBe('study')
    expect(categoryOf('Meeting', { categories, calendars })).toBe('work')
    const other = [{ id: 'other', defaultCategoryId: 'work' }]
    expect(categoryOf('Meeting', { categories, calendars: other })).toBeNull()
  })

  it('gives no category when nothing matches or nothing is set up', () => {
    expect(categoryOf('Dentist', { categories })).toBeNull()
    expect(categoryOf('Dentist', { categories: null })).toBeNull()
    expect(categoryOf('Dentist', { categories: [category('empty')] })).toBeNull()
  })

  it('ignores references to deleted categories', () => {
    const calendars = [{ id: 'test', defaultCategoryId: 'deleted' }]
    expect(categoryOf('Meeting', { categories, calendars })).toBeNull()
    expect(
      categoryOf('Night shift', { categories, keywords: ['shift'], scheduleCategoryId: 'deleted' }),
    ).toBeNull()
  })
})

describe('the link to the "Work today" keywords', () => {
  const linked = { keywords: ['shift'], scheduleCategoryId: 'work' }

  it('makes the linked category claim the same events', () => {
    const categories = [category('work'), category('study')]
    expect(categoryOf('Night Shift', { categories, ...linked })).toBe('work')
    expect(categoryOf('Night Shift', { categories, keywords: ['shift'] })).toBeNull()
  })

  it('still respects the order of categories', () => {
    const categories = [category('study', 'shift'), category('work')]
    expect(categoryOf('Shift', { categories, ...linked })).toBe('study')
  })
})
