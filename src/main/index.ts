import { app, BrowserWindow, ipcMain } from 'electron'
import { IpcChannel, type AppInfo } from '@shared/ipc-contract'
import { parseLaunchFlags } from './launchFlags'
import { createWidgetWindow } from './windows/widgetWindow'

const flags = parseLaunchFlags(process.argv)

// Demo mode gets its own user-data folder so it never reads or overwrites the
// user's real settings and calendar links. Must run before `app.ready`.
if (flags.demo) {
  app.setPath('userData', `${app.getPath('userData')}-demo`)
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

  void app.whenReady().then(() => {
    ipcMain.handle(IpcChannel.GetAppInfo, (): AppInfo => ({
      version: app.getVersion(),
      platform: process.platform,
      isDemo: flags.demo,
    }))

    createWidgetWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWidgetWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
