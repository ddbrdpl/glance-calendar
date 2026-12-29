import { describe, expect, it } from 'vitest'
import {
  daysBetween,
  selectDay,
  shownDay,
  stepDay,
  type SelectedDay,
} from '../../src/shared/core/dayNavigation'

const today = '2026-12-31'

describe('day navigation', () => {
  it('steps across month and year boundaries', () => {
    expect(stepDay(null, today, 1)).toBe('2027-01-01')
    expect(stepDay('2027-01-01', today, 1)).toBe('2027-01-02')
    expect(stepDay('2026-12-01', today, -1)).toBe('2026-11-30')
  })

  it('stores null when the user steps back to today', () => {
    expect(stepDay('2027-01-01', today, -1)).toBeNull()
    expect(stepDay('2026-12-30', today, 1)).toBeNull()
  })

  it('follows today over midnight, but keeps a browsed day', () => {
    const tomorrow = '2027-01-01'
    expect(shownDay(null, today)).toBe(today)
    expect(shownDay(null, tomorrow)).toBe(tomorrow)
    expect(shownDay('2026-12-20', tomorrow)).toBe('2026-12-20')
  })

  it('follows the date again once a browsed day has become today', () => {
    const browsed: SelectedDay = stepDay(null, today, 1)
    const settled = selectDay(shownDay(browsed, '2027-01-01'), '2027-01-01')
    expect(shownDay(settled, '2027-01-02')).toBe('2027-01-02')
  })

  it('counts calendar days across DST changes', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
    expect(daysBetween('2027-01-01', '2026-12-31')).toBe(-1)
    expect(daysBetween(today, today)).toBe(0)
  })
})
