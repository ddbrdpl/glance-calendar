import { describe, expect, it } from 'vitest'
import { buildAgenda, findNextEvent, statusAt } from '../../src/shared/core/agenda'
import { allDay, at, timed } from '../helpers'

describe('statusAt', () => {
  const meeting = timed('Meeting', '2026-03-10T10:00', '2026-03-10T11:00')

  it('is upcoming before the start, current during, past at the end', () => {
    expect(statusAt(meeting, at('2026-03-10T09:59'))).toBe('upcoming')
    expect(statusAt(meeting, at('2026-03-10T10:00'))).toBe('current')
    expect(statusAt(meeting, at('2026-03-10T10:59'))).toBe('current')
    expect(statusAt(meeting, at('2026-03-10T11:00'))).toBe('past')
  })

  it('treats an all-day event as current for the whole day', () => {
    const holiday = allDay('Holiday', '2026-03-10', '2026-03-11')
    expect(statusAt(holiday, at('2026-03-10T23:59'))).toBe('current')
    expect(statusAt(holiday, at('2026-03-11T00:00'))).toBe('past')
  })
})

describe('buildAgenda', () => {
  const events = [
    timed('Lunch', '2026-03-10T12:00', '2026-03-10T13:00'),
    timed('Stand-up', '2026-03-10T09:00', '2026-03-10T09:15'),
    allDay('Trip', '2026-03-10', '2026-03-12'),
    timed('Dentist', '2026-03-11T08:00', '2026-03-11T09:00'),
    timed('Next week', '2026-03-17T08:00', '2026-03-17T09:00'),
    timed('Yesterday', '2026-03-09T08:00', '2026-03-09T09:00'),
  ]

  it('splits events into today and tomorrow, all-day first, then by time', () => {
    const agenda = buildAgenda(events, at('2026-03-10T12:30'))
    expect(agenda.today.map((i) => i.event.title)).toEqual(['Trip', 'Stand-up', 'Lunch'])
    expect(agenda.tomorrow.map((i) => i.event.title)).toEqual(['Trip', 'Dentist'])
  })

  it('marks past, current and upcoming events', () => {
    const agenda = buildAgenda(events, at('2026-03-10T12:30'))
    expect(agenda.today.map((i) => i.status)).toEqual(['current', 'past', 'current'])
    expect(agenda.tomorrow.map((i) => i.status)).toEqual(['current', 'upcoming'])
  })

  it('shows an overnight event on both days', () => {
    const night = timed('Night shift', '2026-03-10T22:00', '2026-03-11T06:00')
    const agenda = buildAgenda([night], at('2026-03-10T08:00'))
    expect(agenda.today).toHaveLength(1)
    expect(agenda.tomorrow).toHaveLength(1)
  })

  it('returns empty lists when there is nothing', () => {
    expect(buildAgenda([], at('2026-03-10T08:00'))).toEqual({ today: [], tomorrow: [], next: null })
  })
})

describe('findNextEvent', () => {
  it('skips the running event, all-day events and the past', () => {
    const events = [
      timed('Running', '2026-03-10T12:00', '2026-03-10T13:00'),
      allDay('Holiday', '2026-03-11', '2026-03-12'),
      timed('Later', '2026-03-12T09:00', '2026-03-12T10:00'),
      timed('Soon', '2026-03-10T15:00', '2026-03-10T16:00'),
    ]
    expect(findNextEvent(events, at('2026-03-10T12:30'))?.title).toBe('Soon')
  })

  it('looks beyond tomorrow', () => {
    const events = [timed('Far', '2026-03-20T09:00', '2026-03-20T10:00')]
    expect(findNextEvent(events, at('2026-03-10T12:30'))?.title).toBe('Far')
  })

  it('returns null when no future timed event exists', () => {
    expect(findNextEvent([], at('2026-03-10T12:30'))).toBeNull()
  })
})
