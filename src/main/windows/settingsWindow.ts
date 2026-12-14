import { BrowserWindow } from 'electron'
import { loadRoute, secureWebPreferences } from './common'

let settingsWindow: BrowserWindow | null = null

/** Opens the settings window, or focuses it if it is already open (there is only ever one). */
export function openSettingsWindow(): BrowserWindow {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore()
    settingsWindow.show()
    settingsWindow.focus()
    return settingsWindow
  }

  const window = new BrowserWindow({
    width: 560,
    height: 720,
    minWidth: 460,
    minHeight: 480,
    show: false,
    title: 'Glance Calendar — Settings',
    autoHideMenuBar: true,
    webPreferences: secureWebPreferences(),
  })
  window.once('ready-to-show', () => window.show())
  window.on('closed', () => {
    settingsWindow = null
  })
  loadRoute(window, 'settings')
  settingsWindow = window
  return window
}
