import { BrowserWindow, screen, type BrowserWindowConstructorOptions } from 'electron'
import type { WindowMode } from '@shared/settings'
import { effectiveMode, needsMoveMode, type WindowModeSupport } from '@shared/windowMode'
import { logger } from '../logger'
import type { SettingsStore } from '../settings/settingsStore'
import { loadRoute, secureWebPreferences } from './common'
import { placeWidget } from './placement'
import type { Win32Desktop } from './win32Desktop'

interface Deps {
  settings: SettingsStore
  support: WindowModeSupport
  win32: Win32Desktop | null
}

/** Window options that differ between modes. */
function modeOptions(mode: WindowMode): BrowserWindowConstructorOptions {
  switch (mode) {
    case 'onTop':
      return { alwaysOnTop: true, skipTaskbar: true }
    case 'normal':
      return {}
    case 'desktop':
      // macOS and X11 have a window type for this; Windows is handled by Win32Desktop.
      return process.platform === 'win32'
        ? { skipTaskbar: true }
        : { type: 'desktop', skipTaskbar: true }
  }
}

/**
 * Owns the widget window: placement, window mode, visibility.
 *
 * The window type can only be set when a window is created, so changing the mode
 * replaces the window. Callers never hold the BrowserWindow itself for that reason.
 */
export class WidgetController {
  private window: BrowserWindow | null = null
  private mode: WindowMode = 'normal'
  private moving = false
  private quitting = false
  private saveTimer: ReturnType<typeof setTimeout> | undefined
  private readonly listeners = new Set<() => void>()

  constructor(private readonly deps: Deps) {
    deps.settings.onChange(() => this.applyMode())
    // A monitor was unplugged or its resolution changed: bring the widget back if needed.
    screen.on('display-removed', () => this.ensureReachable())
    screen.on('display-metrics-changed', () => this.ensureReachable())
  }

  open(): void {
    this.mode = this.targetMode()
    this.create(true)
  }

  isVisible(): boolean {
    return this.window?.isVisible() ?? false
  }

  show(): void {
    if (!this.window) this.open()
    else this.window.show()
  }

  toggle(): void {
    if (this.isVisible()) this.window?.hide()
    else this.show()
  }

  /** Whether the current mode needs "Move widget" because the window ignores the mouse. */
  get canMove(): boolean {
    const { support, settings } = this.deps
    return needsMoveMode(effectiveMode(settings.get().windowMode, support), process.platform)
  }

  get isMoving(): boolean {
    return this.moving
  }

  setMoving(moving: boolean): void {
    this.moving = moving
    this.applyMode()
    if (moving) this.show()
    this.notify()
  }

  /** Lets the window really close; until then, closing it only hides it. */
  prepareToQuit(): void {
    this.quitting = true
  }

  onChange(listener: () => void): void {
    this.listeners.add(listener)
  }

  private notify(): void {
    for (const listener of this.listeners) listener()
  }

  private targetMode(): WindowMode {
    const mode = effectiveMode(this.deps.settings.get().windowMode, this.deps.support)
    return this.moving && needsMoveMode(mode, process.platform) ? 'normal' : mode
  }

  private applyMode(): void {
    const mode = this.targetMode()
    if (!this.window || mode === this.mode) return
    const visible = this.isVisible()
    this.savePosition()
    const old = this.window
    this.mode = mode
    this.window = null
    old.destroy()
    this.create(visible)
  }

  private create(visible: boolean): void {
    const window = new BrowserWindow({
      ...this.placement(),
      frame: false,
      transparent: true,
      hasShadow: false,
      // Electron does not support resizing transparent windows reliably.
      resizable: false,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      show: false,
      title: 'Glance Calendar',
      ...modeOptions(this.mode),
      webPreferences: secureWebPreferences(),
    })
    this.window = window

    window.once('ready-to-show', () => {
      if (this.window !== window) return
      if (this.mode === 'desktop' && this.deps.win32 && !this.deps.win32.pin(window)) {
        logger.warn('Could not pin the widget to the desktop')
      }
      // The widget must not steal focus from whatever the user is doing.
      if (visible) window.showInactive()
      this.notify()
    })
    window.on('show', () => this.notify())
    window.on('hide', () => this.notify())
    window.on('move', () => {
      clearTimeout(this.saveTimer)
      this.saveTimer = setTimeout(() => this.savePosition(), 500)
    })
    window.on('close', (event) => {
      // Alt+F4 hides the widget; only "Quit" in the tray ends the app.
      if (this.quitting) return
      event.preventDefault()
      window.hide()
    })
    window.on('closed', () => {
      if (this.window !== window) return
      this.window = null
      if (this.quitting) return
      // Not our doing (e.g. Explorer restarted, see Win32Desktop): bring the widget back.
      logger.warn('The widget window was closed by the system; re-creating it')
      setTimeout(() => {
        if (!this.window && !this.quitting) this.open()
      }, 1000)
    })
    loadRoute(window, 'widget')
  }

  private placement() {
    return placeWidget(
      this.deps.settings.get().windowBounds,
      screen.getAllDisplays().map((d) => d.workArea),
      screen.getPrimaryDisplay().workArea,
    )
  }

  private ensureReachable(): void {
    this.window?.setBounds(this.placement())
  }

  private savePosition(): void {
    clearTimeout(this.saveTimer)
    if (!this.window || this.window.isDestroyed()) return
    const bounds = this.window.getBounds()
    const saved = this.deps.settings.get().windowBounds
    if (saved && saved.x === bounds.x && saved.y === bounds.y) return
    this.deps.settings
      .update((s) => ({ ...s, windowBounds: bounds }))
      .catch((error: unknown) => logger.warn('Could not save the widget position:', error))
  }
}
