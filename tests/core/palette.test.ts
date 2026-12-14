import { describe, expect, it } from 'vitest'
import { addKeywords } from '../../src/shared/core/keyEvents'
import { CALENDAR_COLORS, pickNextColor } from '../../src/shared/palette'

describe('pickNextColor', () => {
  it('returns the first unused color, ignoring case', () => {
    expect(pickNextColor([])).toBe(CALENDAR_COLORS[0])
    expect(pickNextColor(['#4F7CFF'])).toBe(CALENDAR_COLORS[1])
  })

  it('cycles when every color is taken', () => {
    expect(pickNextColor([...CALENDAR_COLORS])).toBe(CALENDAR_COLORS[0])
    expect(pickNextColor([...CALENDAR_COLORS, '#000000'])).toBe(CALENDAR_COLORS[1])
  })
})

describe('addKeywords', () => {
  it('splits on commas, trims, and keeps the user’s casing', () => {
    expect(addKeywords([], ' Смена , shift,, ')).toEqual(['Смена', 'shift'])
  })

  it('ignores duplicates that differ only in case', () => {
    expect(addKeywords(['Смена'], 'СМЕНА, Směna')).toEqual(['Смена', 'Směna'])
  })
})
