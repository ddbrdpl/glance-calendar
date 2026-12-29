import { describe, expect, it } from 'vitest'
import {
  expandCalendar,
  parseCalendar,
  type ExpandOptions,
} from '../../src/main/calendar/icsParser'
import { buildAgenda } from '../../src/shared/core/agenda'
import { selectKeySchedule } from '../../src/shared/core/keyEvents'
import { addDays, dayInterval, toLocalDate } from '../../src/shared/core/time'
import type { CalendarEvent } from '../../src/shared/core/types'
import { at, readDemo, readFixture } from '../helpers'

const parseIcs = (text: string, options: ExpandOptions) =>
  expandCalendar(parseCalendar(text), options)

const window = { start: at('2026-03-01T00:00'), end: at('2026-04-30T00:00') }
const parse = (file: string) => parseIcs(readFixture(file), { calendarId: 'cal', window })

const startOf = (e: CalendarEvent): Date => {
  if (e.timing.kind !== 'timed') throw new Error('expected a timed event')
  return new Date(e.timing.start)
}

describe('icsParser: recurring events', () => {
  const { events, skipped } = parse('recurring-prague.ics')

  it('expands the weekly rule with EXDATE and cancelled overrides removed', () => {
    expect(skipped).toBe(0)
    expect(events.map((e) => toLocalDate(startOf(e)))).toEqual([
      '2026-03-02',
      '2026-03-09',
      // 03-16 excluded by EXDATE
      '2026-03-23',
      '2026-03-30',
      // 04-06 cancelled
      '2026-04-13',
      '2026-04-20',
      '2026-04-27',
    ])
  })

  it('keeps 09:00 local time across the DST change', () => {
    const regular = events.filter((e) => e.title === 'Weekly sync')
    expect(regular.map((e) => startOf(e).getHours())).toEqual(Array(regular.length).fill(9))
    // Same local time, different UTC time: 08:00Z in winter, 07:00Z in summer.
    expect(startOf(regular[0]!).getUTCHours()).toBe(8)
    expect(startOf(regular.at(-1)!).getUTCHours()).toBe(7)
  })

  it('applies a RECURRENCE-ID override (new time and title)', () => {
    const moved = events.find((e) => toLocalDate(startOf(e)) === '2026-03-23')
    expect(moved?.title).toBe('Weekly sync (moved)')
    expect(startOf(moved!).getHours()).toBe(11)
  })

  it('carries location and produces unique ids', () => {
    expect(events[0]?.location).toBe('Room 1')
    expect(new Set(events.map((e) => e.id)).size).toBe(events.length)
  })
})

describe('icsParser: single events', () => {
  const { events } = parse('mixed.ics')
  const byTitle = (title: string) => events.find((e) => e.title === title)

  it('keeps all-day events as dates with an exclusive end', () => {
    expect(byTitle('Trip to Brno')?.timing).toEqual({
      kind: 'allDay',
      startDate: '2026-03-10',
      endDate: '2026-03-13',
    })
  })

  it('makes an all-day event without DTEND one day long', () => {
    expect(byTitle('Holiday without DTEND')?.timing).toEqual({
      kind: 'allDay',
      startDate: '2026-03-15',
      endDate: '2026-03-16',
    })
  })

  it('reads UTC times as instants', () => {
    expect(byTitle('Night shift')?.timing).toEqual({
      kind: 'timed',
      start: Date.UTC(2026, 2, 10, 21),
      end: Date.UTC(2026, 2, 11, 5),
    })
  })

  it('drops cancelled events and events outside the window', () => {
    expect(byTitle('Cancelled meeting')).toBeUndefined()
    expect(byTitle('Outside the window')).toBeUndefined()
  })

  it('keeps events without a title', () => {
    expect(events.some((e) => e.title === '')).toBe(true)
  })

  it('includes an event that started before the window but is still running', () => {
    const narrow = { start: at('2026-03-11T12:00'), end: at('2026-03-11T13:00') }
    const result = parseIcs(readFixture('mixed.ics'), { calendarId: 'cal', window: narrow })
    expect(result.events.map((e) => e.title)).toEqual(['Trip to Brno'])
  })

  it('returns nothing for an empty calendar', () => {
    const empty = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n'
    expect(parseIcs(empty, { calendarId: 'cal', window })).toEqual({ events: [], skipped: 0 })
  })
})

describe('icsParser: any window from one parse', () => {
  const calendar = parseCalendar(readFixture('recurring-prague.ics'))
  const titlesOn = (day: string) =>
    expandCalendar(calendar, { calendarId: 'cal', window: dayInterval(day) }).events.map(
      (e) => e.title,
    )

  it('expands separate days, including an override and an excluded date', () => {
    expect(titlesOn('2026-03-09')).toEqual(['Weekly sync'])
    expect(titlesOn('2026-03-16')).toEqual([])
    expect(titlesOn('2026-03-23')).toEqual(['Weekly sync (moved)'])
    // The same day again: expanding does not change the parsed data.
    expect(titlesOn('2026-03-09')).toEqual(['Weekly sync'])
  })

  it('has no distance limit for an endless rule', () => {
    const endless = parseCalendar(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        'UID:daily@test',
        'DTSTART:20260101T090000',
        'DTEND:20260101T100000',
        'RRULE:FREQ=DAILY',
        'SUMMARY:Daily',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n'),
    )
    const { events } = expandCalendar(endless, {
      calendarId: 'cal',
      window: dayInterval('2126-01-15'),
    })
    expect(events.map((e) => startOf(e))).toEqual([new Date(2126, 0, 15, 9)])
  })
})

describe('icsParser: floating times (no time zone)', () => {
  const calendar = parseCalendar(
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:shift@test',
      'DTSTART:20260105T070000',
      'DTEND:20260105T153000',
      'RRULE:FREQ=WEEKLY;BYDAY=MO',
      'EXDATE:20260713T070000',
      'SUMMARY:Shift',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:late@test',
      'DTSTART:20260106T003000',
      'DTEND:20260106T013000',
      'RRULE:FREQ=WEEKLY;BYDAY=TU',
      'SUMMARY:Just after midnight',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n'),
  )
  const on = (day: string) =>
    expandCalendar(calendar, { calendarId: 'cal', window: dayInterval(day) }).events

  it('keeps local time when a winter rule reaches summer', () => {
    expect(on('2026-07-06').map((e) => e.timing)).toEqual([
      { kind: 'timed', start: at('2026-07-06T07:00'), end: at('2026-07-06T15:30') },
    ])
  })

  it('applies a floating EXDATE in summer', () => {
    expect(on('2026-07-13')).toEqual([])
  })

  it('keeps the weekday of an event just after midnight', () => {
    expect(on('2026-01-13').map(startOf)).toEqual([new Date(2026, 0, 13, 0, 30)])
    expect(on('2026-07-07').map(startOf)).toEqual([new Date(2026, 6, 7, 0, 30)])
  })
})

describe('demo calendars', () => {
  // The demo must never go stale: check the four weeks starting today, whatever "today" is.
  const today = toLocalDate(Date.now())
  const demoWindow = { start: dayInterval(today).start, end: dayInterval(addDays(today, 28)).end }
  const events = [
    ...parseIcs(readDemo('work.ics'), { calendarId: 'work', window: demoWindow }).events,
    ...parseIcs(readDemo('personal.ics'), { calendarId: 'personal', window: demoWindow }).events,
  ]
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
})
