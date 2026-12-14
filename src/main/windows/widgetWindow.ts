import { BrowserWindow } from 'electron'
import { loadRoute, secureWebPreferences } from './common'

/**
 * Creates the widget window. Still a plain window; the frameless, transparent,
 * desktop-level behaviour arrives in the "shell" stage.
 */
export function createWidgetWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 360,
    height: 560,
    show: false,
    title: 'Glance Calendar',
    webPreferences: secureWebPreferences(),
  })
  window.once('ready-to-show', () => window.show())
  loadRoute(window, 'widget')
  return window
}
