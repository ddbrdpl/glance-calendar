import { describe, expect, it } from 'vitest'
import { parseLaunchFlags } from '../../src/main/launchFlags'

describe('parseLaunchFlags', () => {
  it('enables demo mode when --demo is passed', () => {
    expect(parseLaunchFlags(['electron', '.', '--demo'])).toEqual({ demo: true })
  })

  it('defaults to normal mode', () => {
    expect(parseLaunchFlags(['electron', '.'])).toEqual({ demo: false })
  })
})
