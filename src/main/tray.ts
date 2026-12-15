import { app, Menu, nativeImage, Tray } from 'electron'
import type { AutoLaunch } from './autoLaunch'
import type { CalendarService } from './calendar/calendarService'
import type { RefreshScheduler } from './calendar/scheduler'
import type { Localization } from './localization'
import { logger } from './logger'
import { resourcePath } from './paths'
import type { SettingsStore } from './settings/settingsStore'
import { trayMenu, trayTooltip } from './trayMenu'
import { openSettingsWindow } from './windows/settingsWindow'
import type { WidgetController } from './windows/widgetController'

interface Deps {
  widget: WidgetController
  calendars: CalendarService
  scheduler: RefreshScheduler
  autoLaunch: AutoLaunch
  localization: Localization
  settings: SettingsStore
}

export function createTray({
  widget,
  calendars,
  scheduler,
  autoLaunch,
  localization,
  settings,
}: Deps): void {
  // macOS recolors "Template" images to match the menu bar; @2x variants are picked up by name.
  const icon = process.platform === 'darwin' ? 'trayTemplate.png' : 'tray.png'
  const tray = new Tray(nativeImage.createFromPath(resourcePath('icons', icon)))

  const updateTooltip = () =>
    tray.setToolTip(
      trayTooltip(calendars.getState(), Date.now(), localization.locale, localization.t),
    )

  const updateMenu = async () => {
    const template = trayMenu(
      {
        widgetVisible: widget.isVisible(),
        canMove: widget.canMove,
        moving: widget.isMoving,
        refreshing: calendars.getState().refreshing,
        autoLaunch: await autoLaunch.status(),
      },
      {
        toggleWidget: () => widget.toggle(),
        setMoving: (moving) => widget.setMoving(moving),
        refresh: () => void scheduler.runNow(),
        openSettings: () => void openSettingsWindow(localization),
        setAutoLaunch: (enabled) =>
          void autoLaunch
            .set(enabled)
            .catch((error: unknown) => logger.error('Could not change start at login:', error)),
        quit: () => app.quit(),
      },
      localization.t,
    )
    tray.setContextMenu(Menu.buildFromTemplate(template))
  }

  const update = () => {
    updateTooltip()
    void updateMenu()
  }
  widget.onChange(update)
  calendars.onChange(update)
  autoLaunch.onChange(update)
  settings.onChange(update)
  // The interval also keeps a reference to the tray: a garbage-collected Tray vanishes.
  setInterval(updateTooltip, 60_000)
  update()

  // Left click toggles the widget on Windows; macOS and most Linux desktops open the menu instead.
  if (process.platform === 'win32') tray.on('click', () => widget.toggle())
}
