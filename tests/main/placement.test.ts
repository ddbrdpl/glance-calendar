import { describe, expect, it } from 'vitest'
import { placeWidget, WIDGET_SIZE } from '../../src/main/windows/placement'

const primary = { x: 0, y: 0, width: 1920, height: 1040 }
const second = { x: -1280, y: 0, width: 1280, height: 984 }
const saved = (x: number, y: number) => ({ x, y, ...WIDGET_SIZE })
const corner = { x: 1920 - 360 - 24, y: 24, ...WIDGET_SIZE }

describe('placeWidget', () => {
  it('starts in the top-right corner of the primary screen', () => {
    expect(placeWidget(undefined, [primary], primary)).toEqual(corner)
  })

  it('restores the saved position, also on a second monitor with negative coordinates', () => {
    expect(placeWidget(saved(100, 200), [primary], primary)).toEqual(saved(100, 200))
    expect(placeWidget(saved(-900, 50), [primary, second], primary)).toEqual(saved(-900, 50))
  })

  it('returns to the primary screen when the monitor is gone', () => {
    expect(placeWidget(saved(-900, 50), [primary], primary)).toEqual(corner)
  })

  it('allows hanging off an edge as long as the header can be grabbed', () => {
    expect(placeWidget(saved(1800, 600), [primary], primary)).toEqual(saved(1800, 600))
    expect(placeWidget(saved(1900, 600), [primary], primary)).toEqual(corner)
    expect(placeWidget(saved(100, -200), [primary], primary)).toEqual(corner)
    expect(placeWidget(saved(100, 1030), [primary], primary)).toEqual(corner)
  })
})
