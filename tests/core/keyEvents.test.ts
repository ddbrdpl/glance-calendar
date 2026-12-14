import { describe, expect, it } from 'vitest'
import {
  matchesKeyword,
  mergeIntervals,
  normalizeKeywords,
  selectKeySchedule,
} from '../../src/shared/core/keyEvents'
import { allDay, at, timed } from '../helpers'

describe('keyword matching', () => {
  it('normalizes keywords: trim, lower-case, no empties or duplicates', () => {
    expect(normalizeKeywords(['  Смена ', 'смена', '', 'Shift'])).toEqual(['смена', 'shift'])
  })

  it('matches case-insensitively, including Cyrillic and Czech', () => {
    expect(matchesKeyword('СМЕНА (утро)', ['смена'])).toBe(true)
    expect(matchesKeyword('Ranní SMĚNA', ['směna'])).toBe(true)
    expect(matchesKeyword('Dentist', ['смена', 'shift'])).toBe(false)
  })
})

describe('mergeIntervals', () => {
  it('merges overlapping and touching intervals, keeps gaps', () => {
    expect(
      mergeIntervals([
        { start: 15, end: 19 },
        { start: 7, end: 11 },
        { start: 10, end: 12 },
        { start: 19, end: 20 },
      ]),
    ).toEqual([
      { start: 7, end: 12 },
      { start: 15, end: 20 },
    ])
  })
})

describe('selectKeySchedule', () => {
  const day = '2026-03-10'

  it('is disabled when no keywords are configured', () => {
    expect(selectKeySchedule([], ['  '], day)).toEqual({ kind: 'disabled' })
  })

  it('reports a day off when nothing matches', () => {
    const events = [timed('Dentist', '2026-03-10T08:00', '2026-03-10T09:00')]
    expect(selectKeySchedule(events, ['смена'], day)).toEqual({ kind: 'off' })
  })

  it('returns the shift hours', () => {
    const events = [timed('Смена', '2026-03-10T07:00', '2026-03-10T17:00')]
    const schedule = selectKeySchedule(events, ['смена'], day)
    expect(schedule).toMatchObject({
      kind: 'timed',
      blocks: [{ start: at('2026-03-10T07:00'), end: at('2026-03-10T17:00') }],
    })
  })

  it('keeps a split shift as two blocks', () => {
    const events = [
      timed('Shift (afternoon)', '2026-03-10T15:00', '2026-03-10T19:00'),
      timed('Shift (morning)', '2026-03-10T07:00', '2026-03-10T11:00'),
    ]
    const schedule = selectKeySchedule(events, ['shift'], day)
    expect(schedule.kind === 'timed' && schedule.blocks).toHaveLength(2)
  })

  it('assigns a night shift to the day it starts', () => {
    const night = timed('Night shift', '2026-03-10T22:00', '2026-03-11T06:00')
    expect(selectKeySchedule([night], ['shift'], '2026-03-10').kind).toBe('timed')
    expect(selectKeySchedule([night], ['shift'], '2026-03-11').kind).toBe('off')
  })

  it('prefers matching all-day events', () => {
    const events = [allDay('Shift (on call)', '2026-03-09', '2026-03-12')]
    expect(selectKeySchedule(events, ['shift'], day).kind).toBe('allDay')
  })
})
