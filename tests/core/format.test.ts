import { describe, expect, it } from 'vitest'
import {
  eventTimeLabel,
  formatCountdown,
  formatHeaderDate,
  formatRelativeDay,
  formatTimeRange,
  formatUpdatedAt,
} from '../../src/shared/format'
import { allDay, at, timed } from '../helpers'

// ICU separates some parts with narrow/no-break spaces; compare with plain spaces.
const plain = (s: string | null) => s?.replace(/[\u202f\u00a0\u2009]/g, ' ')

describe('formatTimeRange', () => {
  const range = { start: at('2026-03-10T07:00'), end: at('2026-03-10T17:00') }

  it('uses 24-hour time for ru and cs', () => {
    expect(formatTimeRange(range, 'ru')).toBe('7:00–17:00')
    expect(formatTimeRange(range, 'cs')).toBe('7:00–17:00')
  })

  it('uses 12-hour time for en-US', () => {
    expect(plain(formatTimeRange(range, 'en-US'))).toBe('7:00 AM–5:00 PM')
  })

  it('shows plain times for a range across midnight', () => {
    const night = { start: at('2026-03-10T22:00'), end: at('2026-03-11T06:00') }
    expect(plain(formatTimeRange(night, 'ru'))).toBe('22:00–6:00')
  })
})

describe('formatRelativeDay', () => {
  it('uses words for near days and correct plurals for others', () => {
    expect(formatRelativeDay(-1, 'ru')).toBe('вчера')
    expect(formatRelativeDay(3, 'ru')).toBe('через 3 дня')
    expect(formatRelativeDay(-5, 'ru')).toBe('5 дней назад')
    expect(formatRelativeDay(1, 'en-GB')).toBe('tomorrow')
    expect(formatRelativeDay(5, 'cs')).toBe('za 5 dní')
  })
})

describe('eventTimeLabel', () => {
  const night = timed('Night shift', '2026-03-10T22:00', '2026-03-11T06:00')

  it('labels an overnight event "from" on its first day and "until" on the next', () => {
    expect(eventTimeLabel(night, '2026-03-10', 'ru')).toEqual({ kind: 'from', time: '22:00' })
    expect(eventTimeLabel(night, '2026-03-11', 'ru')).toEqual({ kind: 'until', time: '6:00' })
  })

  it('labels all-day events and events covering the whole day as all day', () => {
    expect(eventTimeLabel(allDay('Trip', '2026-03-10', '2026-03-12'), '2026-03-10', 'en')).toEqual({
      kind: 'allDay',
    })
    const long = timed('Conference', '2026-03-09T08:00', '2026-03-12T18:00')
    expect(eventTimeLabel(long, '2026-03-10', 'en').kind).toBe('allDay')
  })

  it('gives a range for an ordinary event', () => {
    const lunch = timed('Lunch', '2026-03-10T12:00', '2026-03-10T13:00')
    expect(eventTimeLabel(lunch, '2026-03-10', 'cs').kind).toBe('range')
  })
})

describe('formatCountdown', () => {
  const MIN = 60_000

  it('shows hours and minutes in the user’s language', () => {
    expect(plain(formatCountdown(65 * MIN, 'en'))).toBe('1h 5m')
    expect(plain(formatCountdown(65 * MIN, 'ru'))).toBe('1 ч 5 мин')
    expect(plain(formatCountdown(65 * MIN, 'cs'))).toBe('1 h 5 m')
  })

  it('drops minutes past one day', () => {
    expect(plain(formatCountdown((2 * 24 + 3) * 60 * MIN + 7 * MIN, 'en'))).toBe('2 days, 3 hr')
  })

  it('returns null when the event starts now', () => {
    expect(formatCountdown(0, 'en')).toBeNull()
    expect(formatCountdown(-MIN, 'en')).toBeNull()
  })
})

describe('dates', () => {
  it('formats the header date', () => {
    expect(formatHeaderDate(at('2026-03-10T12:00'), 'ru')).toEqual({
      weekday: 'вторник',
      date: '10 марта 2026 г.',
    })
    expect(formatHeaderDate(at('2026-03-10T12:00'), 'cs').weekday).toBe('úterý')
  })

  it('shows only the time for an update made today', () => {
    expect(formatUpdatedAt(at('2026-03-10T08:05'), at('2026-03-10T12:00'), 'ru')).toBe('8:05')
    expect(formatUpdatedAt(at('2026-03-09T08:05'), at('2026-03-10T12:00'), 'ru')).toContain('09.03')
  })
})
