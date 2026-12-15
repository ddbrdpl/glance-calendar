import { app, nativeTheme, net, powerMonitor } from 'electron'
import type { AppInfo } from '@shared/ipc-contract'
import { windowModeSupport } from '@shared/windowMode'
import { AutoLaunch } from './autoLaunch'
import { CacheStore } from './calendar/cacheStore'
import { CalendarService } from './calendar/calendarService'
import type { FetchFn } from './calendar/fetcher'
import { RefreshScheduler } from './calendar/scheduler'
import { demoSource, networkSource } from './calendar/sources'
import { applyDemoSettings } from './demo'
import { registerIpc } from './ipc'
import { parseLaunchFlags } from './launchFlags'
import { Localization } from './localization'
import { logger } from './logger'
import { resourcePath, userDataPaths } from './paths'
import { electronCipher } from './settings/electronCipher'
import { SecretStore } from './settings/secretStore'
import { SettingsStore } from './settings/settingsStore'
import { createTray } from './tray'
import { openSettingsWindow, updateSettingsTitle } from './windows/settingsWindow'
import { WidgetController } from './windows/widgetController'
import { loadWin32Desktop } from './windows/win32Desktop'

const flags = parseLaunchFlags(process.argv)
let widget: WidgetController | null = null

// Demo mode gets its own user-data folder so it never reads or overwrites the
// user's real settings and calendar links. Must run before `app.ready`.
if (flags.demo) {
  app.setPath('userData', `${app.getPath('userData')}-demo`)
}
// Development only: point the app at a throw-away profile, e.g. for end-to-end checks.
const devUserData = process.env['GLANCE_USER_DATA']
if (devUserData && !app.isPackaged) app.setPath('userData', devUserData)

/**
 * Composition root: the only place that creates services and wires them
 * together. Everything else receives its dependencies, which keeps it testable.
 */
async function bootstrap(): Promise<void> {
  const paths = userDataPaths()
  const settings = await SettingsStore.open(paths.settings)
  if (flags.demo) await settings.update(applyDemoSettings)

  const secrets = new SecretStore(paths.secrets, electronCipher)
  // Electron's net.fetch uses Chromium's network stack: system proxy and certificates just work.
  const fetchFn: FetchFn = (url, init) => net.fetch(url, init)

  const calendars = new CalendarService({
    settings,
    cache: new CacheStore(paths.cacheDir),
    source: flags.demo ? demoSource(resourcePath('demo')) : networkSource(secrets, fetchFn),
  })
  const scheduler = new RefreshScheduler(
    () => calendars.refresh(),
    () => settings.get().refreshMinutes * 60_000,
  )

  const appInfo: AppInfo = {
    version: app.getVersion(),
    platform: process.platform,
    isDemo: flags.demo,
  }

  const win32 = await loadWin32Desktop()
  const windowModes = windowModeSupport({
    platform: process.platform,
    isWayland: process.env['XDG_SESSION_TYPE'] === 'wayland' || !!process.env['WAYLAND_DISPLAY'],
    hasWin32: win32 !== null,
  })
  const autoLaunch = new AutoLaunch(app.isPackaged && !flags.demo)

  const localization = new Localization(settings)
  settings.onChange(() => updateSettingsTitle(localization))

  // One switch for everything: web pages (prefers-color-scheme), native menus and title bars.
  const applyTheme = () => {
    nativeTheme.themeSource = settings.get().theme
  }
  applyTheme()
  settings.onChange(applyTheme)

  registerIpc({
    appInfo,
    settings,
    secrets,
    calendars,
    scheduler,
    fetchFn,
    windowModes,
    autoLaunch,
    localization,
  })

  await calendars.init()
  const controller = new WidgetController({ settings, support: windowModes, win32 })
  widget = controller
  controller.open()
  createTray({ widget: controller, calendars, scheduler, autoLaunch, localization, settings })
  // First launch: nothing to show yet, so take the user straight to setup.
  if (settings.get().calendars.length === 0) openSettingsWindow(localization)
  void scheduler.start()

  // After sleep the data may be hours old; refresh right away.
  powerMonitor.on('resume', () => void scheduler.runNow())
  powerMonitor.on('unlock-screen', () => void scheduler.runNow())
}

// A desktop widget should exist once; a second launch just shows the first one again.
// That is also the way back to a hidden widget on Linux desktops without a tray.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => widget?.show())
  app.on('activate', () => widget?.show())
  app.on('before-quit', () => widget?.prepareToQuit())
  // A widget lives in the tray, not in the Dock.
  app.dock?.hide()

  app
    .whenReady()
    .then(bootstrap)
    .catch((error: unknown) => {
      logger.error('Startup failed:', error)
      app.exit(1)
    })

  // Keep running in the tray when every window is closed; "Quit" in the tray menu ends the app.
  app.on('window-all-closed', () => {})
}
