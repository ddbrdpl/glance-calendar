import { join } from 'node:path'
import { BrowserWindow } from 'electron'

/**
 * Creates the widget window. Stage 0 keeps it a plain window; the frameless,
 * transparent, desktop-level behaviour arrives in the "shell" stage.
 */
export function createWidgetWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 360,
    height: 520,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      // Security baseline: the renderer is an untrusted web page with no Node access.
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  })

  window.once('ready-to-show', () => window.show())

  // Never let the renderer open new windows or navigate away from the app.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (devServerUrl) {
    void window.loadURL(devServerUrl)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return window
}
