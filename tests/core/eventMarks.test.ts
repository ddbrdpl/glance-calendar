import { describe, expect, it } from 'vitest'
import type { CategorySettings } from '../../src/shared/core/categories'
import { createEventMarker } from '../../src/shared/eventMarks'
import { timed } from '../helpers'

const calendars = [
  { id: 'test', name: 'Personal', color: '#00ff00' },
  { id: 'other', name: 'Other', color: '#0000ff' },
]
const settings = (categories: CategorySettings['categories']): CategorySettings => ({
  categories,
  keywords: [],
  scheduleCategoryId: null,
  calendars,
})
const work = { id: 'w', name: 'Work', color: '#ff0000', keywords: ['shift'], inTotals: true }
const shift = timed('Shift', '2026-12-01T09:00', '2026-12-01T10:00')
const dentist = timed('Dentist', '2026-12-01T09:00', '2026-12-01T10:00')

describe('createEventMarker', () => {
  it.each([null, []])('uses the calendar color while there are no categories (%s)', (none) => {
    const mark = createEventMarker(settings(none), calendars)
    expect(mark(shift)).toEqual({ bar: '#00ff00', dot: null, label: 'Personal' })
  })

  it('shows the category as the bar and the calendar as the dot', () => {
    const mark = createEventMarker(settings([work]), calendars)
    expect(mark(shift)).toEqual({ bar: '#ff0000', dot: '#00ff00', label: 'Work · Personal' })
  })

  it('gives an event without a category a neutral bar', () => {
    const mark = createEventMarker(settings([work]), calendars)
    expect(mark(dentist)).toEqual({ bar: null, dot: '#00ff00', label: 'Personal' })
  })

  it('leaves the dot out when there is only one calendar', () => {
    const mark = createEventMarker(settings([work]), calendars.slice(0, 1))
    expect(mark(shift).dot).toBeNull()
  })
})
