import type { BrowserWindow } from 'electron'
import { logger } from '../logger'

const HWND_BOTTOM = 1
const GWLP_HWNDPARENT = -8
const SWP_NOSIZE = 0x0001
const SWP_NOMOVE = 0x0002
const SWP_NOACTIVATE = 0x0010

export interface Win32Desktop {
  /** Pins a window to the desktop until it is closed. Returns false if Windows refused. */
  pin(window: BrowserWindow): boolean
}

/**
 * "Desktop widget" behaviour on Windows, which Electron has no API for.
 *
 * 1. `SetWindowPos(HWND_BOTTOM)` puts the widget under all other windows. Windows
 *    raises a window whenever it is activated, so this is repeated on every focus.
 * 2. The widget's *owner* is set to Progman, the desktop window. An owned window is
 *    always drawn above its owner, so "Show desktop" (Win+D), which raises the desktop
 *    over everything, keeps the widget visible.
 *
 * This is deliberately not the better-known WorkerW trick (re-parenting into a hidden
 * wallpaper window): that relies on undocumented internals that changed in 24H2.
 * The trade-off of 2: if Explorer restarts, Windows may destroy the widget along with
 * its owner; WidgetController re-creates it.
 */
export async function loadWin32Desktop(): Promise<Win32Desktop | null> {
  if (process.platform !== 'win32') return null
  try {
    // Loaded lazily, so macOS and Linux never touch the native module.
    const { default: koffi } = await import('koffi')
    const user32 = koffi.load('user32.dll')
    const setWindowPos = user32.func(
      'bool __stdcall SetWindowPos(intptr_t hwnd, intptr_t after, int x, int y, int cx, int cy, uint32_t flags)',
    )
    const findWindow = user32.func('intptr_t __stdcall FindWindowW(str16 cls, str16 title)')
    const setWindowLongPtr = user32.func(
      'intptr_t __stdcall SetWindowLongPtrW(intptr_t hwnd, int index, intptr_t value)',
    )

    return {
      pin(window) {
        const hwnd = window.getNativeWindowHandle().readBigInt64LE()
        const sendToBottom = (): boolean =>
          Boolean(
            setWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE),
          )

        const progman: unknown = findWindow('Progman', null)
        if (progman) setWindowLongPtr(hwnd, GWLP_HWNDPARENT, progman)

        window.on('focus', sendToBottom)
        window.on('show', sendToBottom)
        return sendToBottom()
      },
    }
  } catch (error) {
    logger.warn('Desktop mode is unavailable:', error)
    return null
  }
}
