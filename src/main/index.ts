import { app, BrowserWindow, net, powerMonitor } from 'electron'
import type { AppInfo } from '@shared/ipc-contract'
import { CacheStore } from './calendar/cacheStore'
import { CalendarService } from './calendar/calendarService'
import type { FetchFn } from './calendar/fetcher'
import { RefreshScheduler } from './calendar/scheduler'
import { demoSource, networkSource } from './calendar/sources'
import { applyDemoSettings } from './demo'
import { registerIpc } from './ipc'
import { parseLaunchFlags } from './launchFlags'
import { logger } from './logger'
import { resourcePath, userDataPaths } from './paths'
import { electronCipher } from './settings/electronCipher'
import { SecretStore } from './settings/secretStore'
import { SettingsStore } from './settings/settingsStore'
import { openSettingsWindow } from './windows/settingsWindow'
import { createWidgetWindow } from './windows/widgetWindow'

const flags = parseLaunchFlags(process.argv)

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
  registerIpc({ appInfo, settings, secrets, calendars, scheduler, fetchFn })

  await calendars.init()
  createWidgetWindow()
  // First launch: nothing to show yet, so take the user straight to setup.
  if (settings.get().calendars.length === 0) openSettingsWindow()
  void scheduler.start()

  // After sleep the data may be hours old; refresh right away.
  powerMonitor.on('resume', () => void scheduler.runNow())
  powerMonitor.on('unlock-screen', () => void scheduler.runNow())

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWidgetWindow()
  })
}

// A desktop widget should exist once; a second launch just focuses the first.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows()
    window?.show()
    window?.focus()
  })

  app
    .whenReady()
    .then(bootstrap)
    .catch((error: unknown) => {
      logger.error('Startup failed:', error)
      app.exit(1)
    })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
