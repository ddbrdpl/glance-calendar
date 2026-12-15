import { BrowserWindow } from 'electron'
import type { Localization } from '../localization'
import { loadRoute, secureWebPreferences } from './common'

let settingsWindow: BrowserWindow | null = null

const title = ({ t }: Localization): string => `Glance Calendar — ${t('common.settings')}`

/** Follows a language change while the window is open. */
export function updateSettingsTitle(localization: Localization): void {
  settingsWindow?.setTitle(title(localization))
}

/** Opens the settings window, or focuses it if it is already open (there is only ever one). */
export function openSettingsWindow(localization: Localization): BrowserWindow {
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
    title: title(localization),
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
