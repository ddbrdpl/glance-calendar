import { join } from 'node:path'
import type { BrowserWindow, WebPreferences } from 'electron'

/** The renderer is an untrusted web page: no Node, isolated from the preload, sandboxed. */
export const secureWebPreferences = (): WebPreferences => ({
  preload: join(__dirname, '../preload/index.js'),
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
})

export type Route = 'widget' | 'settings'

/**
 * Hardens a window and loads one screen of the single renderer bundle.
 * The screen is chosen by the URL hash (`#settings`), so both windows share
 * one build and one set of styles.
 */
export function loadRoute(window: BrowserWindow, route: Route): void {
  // Never let the renderer open new windows or navigate away from the app.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())

  // Keep the title given to BrowserWindow; the shared index.html would overwrite it.
  window.on('page-title-updated', (event) => event.preventDefault())

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (devServerUrl) {
    void window.loadURL(`${devServerUrl}#${route}`)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'), { hash: route })
  }
}
