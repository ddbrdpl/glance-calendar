import { describe, expect, it } from 'vitest'
import {
  addDays,
  dayInterval,
  monthToDate,
  splitDuration,
  toLocalDate,
} from '../../src/shared/core/time'
import { at } from '../helpers'

describe('time helpers', () => {
  it('formats the local date of an instant', () => {
    // 23:30 UTC on 9 March is already 10 March in Prague (UTC+1).
    expect(toLocalDate(Date.UTC(2026, 2, 9, 23, 30))).toBe('2026-03-10')
  })

  it('adds calendar days across month and year boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('handles the 23-hour day when DST starts', () => {
    // Clocks jump 02:00 → 03:00 in Prague on 2026-03-29.
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29')
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30')
    const { start, end } = dayInterval('2026-03-29')
    expect((end - start) / 3_600_000).toBe(23)
    expect(start).toBe(at('2026-03-29T00:00'))
  })

  it('covers the month so far', () => {
    const now = at('2026-12-29T10:30')
    expect(monthToDate(now)).toEqual({ start: at('2026-12-01T00:00'), end: now })
    const firstMinute = at('2027-01-01T00:01')
    expect(monthToDate(firstMinute)).toEqual({ start: at('2027-01-01T00:00'), end: firstMinute })
  })

  it('splits durations for a countdown, rounding minutes up', () => {
    expect(splitDuration(0)).toEqual({ days: 0, hours: 0, minutes: 0 })
    expect(splitDuration(30_000)).toEqual({ days: 0, hours: 0, minutes: 1 })
    expect(splitDuration((26 * 60 + 5) * 60_000)).toEqual({ days: 1, hours: 2, minutes: 5 })
    expect(splitDuration(-5_000)).toEqual({ days: 0, hours: 0, minutes: 0 })
  })
})
