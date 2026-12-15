import type { WindowMode } from './settings'

/**
 * Why a window mode cannot work on this machine.
 * - `wayland`: Wayland has no protocol that lets an ordinary app choose its stacking order.
 * - `native-unavailable`: the Win32 calls we need could not be loaded.
 */
export type UnsupportedReason = 'wayland' | 'native-unavailable'

export type WindowModeSupport = Record<WindowMode, UnsupportedReason | null>

export interface PlatformTraits {
  platform: string
  isWayland: boolean
  /** Windows only: whether the Win32 bindings loaded. */
  hasWin32: boolean
}

export function windowModeSupport(traits: PlatformTraits): WindowModeSupport {
  if (traits.platform === 'linux' && traits.isWayland) {
    return { desktop: 'wayland', onTop: 'wayland', normal: null }
  }
  if (traits.platform === 'win32' && !traits.hasWin32) {
    return { desktop: 'native-unavailable', onTop: null, normal: null }
  }
  return { desktop: null, onTop: null, normal: null }
}

/** The mode actually used: the requested one, or `normal` when it is not supported here. */
export function effectiveMode(requested: WindowMode, support: WindowModeSupport): WindowMode {
  return support[requested] === null ? requested : 'normal'
}

/**
 * Windows of type `desktop` get no mouse input on macOS, and on X11 it depends on the window
 * manager. There the widget is moved by temporarily switching it to a normal window.
 */
export function needsMoveMode(mode: WindowMode, platform: string): boolean {
  return mode === 'desktop' && platform !== 'win32'
}
