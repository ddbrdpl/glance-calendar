import { describe, expect, it } from 'vitest'
import { effectiveMode, needsMoveMode, windowModeSupport } from '../../src/shared/windowMode'

const traits = (platform: string, isWayland = false, hasWin32 = platform === 'win32') => ({
  platform,
  isWayland,
  hasWin32,
})

describe('window modes', () => {
  it('supports desktop mode on Windows, macOS and X11', () => {
    for (const platform of ['win32', 'darwin', 'linux']) {
      const support = windowModeSupport(traits(platform))
      expect(effectiveMode('desktop', support), platform).toBe('desktop')
    }
  })

  it('falls back to a normal window on Wayland', () => {
    const support = windowModeSupport(traits('linux', true))
    expect(support.desktop).toBe('wayland')
    expect(effectiveMode('desktop', support)).toBe('normal')
    expect(effectiveMode('onTop', support)).toBe('normal')
  })

  it('falls back only for desktop mode when the Win32 bindings are missing', () => {
    const support = windowModeSupport(traits('win32', false, false))
    expect(effectiveMode('desktop', support)).toBe('normal')
    expect(effectiveMode('onTop', support)).toBe('onTop')
  })

  it('needs a separate move mode where desktop windows ignore the mouse', () => {
    expect(needsMoveMode('desktop', 'darwin')).toBe(true)
    expect(needsMoveMode('desktop', 'win32')).toBe(false)
    expect(needsMoveMode('normal', 'darwin')).toBe(false)
  })
})
