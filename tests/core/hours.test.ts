import { describe, expect, it } from 'vitest'
import { buildCategoryRules } from '../../src/shared/core/categories'
import { sumHours } from '../../src/shared/core/hours'
import { dayInterval, monthToDate } from '../../src/shared/core/time'
import type { CalendarEvent } from '../../src/shared/core/types'
import { allDay, at, timed } from '../helpers'

const HOUR = 3_600_000
const category = (id: string, keyword: string) => ({
  id,
  name: id,
  color: '#112233',
  keywords: [keyword],
  inTotals: true,
})
const rules = buildCategoryRules({
  categories: [category('work', 'shift'), category('study', 'lecture')],
  keywords: [],
  scheduleCategoryId: null,
  calendars: [],
})

/** Hours per category from the 1st of the month to `now`. */
const hours = (events: CalendarEvent[], now: string) =>
  Object.fromEntries(
    sumHours(events, rules, monthToDate(at(now))).map((h) => [h.categoryId, h.ms / HOUR]),
  )

describe('sumHours', () => {
  it('adds up the durations per category, in category order', () => {
    const events = [
      timed('Lecture', '2026-12-02T10:00', '2026-12-02T11:30'),
      timed('Shift', '2026-12-01T07:00', '2026-12-01T15:30'),
      timed('Shift', '2026-12-03T07:00', '2026-12-03T15:30'),
      timed('Dentist', '2026-12-03T16:00', '2026-12-03T17:00'),
    ]
    expect(hours(events, '2026-12-10T12:00')).toEqual({ work: 17, study: 1.5 })
    const order = sumHours(events, rules, monthToDate(at('2026-12-10T12:00')))
    expect(order.map((h) => h.categoryId)).toEqual(['work', 'study'])
  })

  it('counts overlapping events of one category once', () => {
    const events = [
      timed('Shift', '2026-12-01T07:00', '2026-12-01T15:00'),
      timed('Shift handover', '2026-12-01T14:00', '2026-12-01T16:00'),
      timed('Shift call', '2026-12-01T08:00', '2026-12-01T09:00'),
    ]
    expect(hours(events, '2026-12-10T12:00')).toEqual({ work: 9 })
  })

  it('counts overlapping events of different categories in full', () => {
    const events = [
      timed('Shift', '2026-12-01T08:00', '2026-12-01T12:00'),
      timed('Lecture', '2026-12-01T11:00', '2026-12-01T13:00'),
    ]
    expect(hours(events, '2026-12-10T12:00')).toEqual({ work: 4, study: 2 })
  })

  it('cuts a night shift at the start of the month', () => {
    const night = timed('Night shift', '2026-11-30T22:00', '2026-12-01T06:00')
    expect(hours([night], '2026-12-10T12:00')).toEqual({ work: 6 })
    // Seen from November, the evening part belongs to that month.
    expect(hours([night], '2026-11-30T23:59')['work']).toBeCloseTo(119 / 60)
  })

  it('counts the current event up to now and ignores future ones', () => {
    const events = [
      timed('Shift', '2026-12-10T07:00', '2026-12-10T15:30'),
      timed('Shift', '2026-12-11T07:00', '2026-12-11T15:30'),
    ]
    expect(hours(events, '2026-12-10T09:15')).toEqual({ work: 2.25 })
    expect(hours(events, '2026-12-10T07:00')).toEqual({})
  })

  it('counts real time when the clocks change', () => {
    // Prague: 2026-03-29 has 23 hours, 2026-10-25 has 25.
    const spring = timed('Night shift', '2026-03-28T22:00', '2026-03-29T06:00')
    const autumn = timed('Night shift', '2026-10-24T22:00', '2026-10-25T06:00')
    expect(hours([spring], '2026-03-30T12:00')).toEqual({ work: 7 })
    expect(hours([autumn], '2026-10-30T12:00')).toEqual({ work: 9 })
  })

  it('skips all-day events and events without duration', () => {
    const events = [
      allDay('Shift', '2026-12-02', '2026-12-03'),
      timed('Shift reminder', '2026-12-02T09:00', '2026-12-02T09:00'),
    ]
    expect(hours(events, '2026-12-10T12:00')).toEqual({})
  })

  it('works for any range, not only the current month', () => {
    const events = [timed('Shift', '2026-12-01T22:00', '2026-12-02T06:00')]
    expect(sumHours(events, rules, dayInterval('2026-12-02'))).toEqual([
      { categoryId: 'work', ms: 6 * HOUR },
    ])
  })
})
