import type { MenuItemConstructorOptions } from 'electron'
import type { TFunction } from 'i18next'
import type { CalendarState } from '@shared/calendarState'
import { findNextEvent } from '@shared/core/agenda'
import { formatCountdown } from '@shared/format'
import type { AutoLaunchStatus } from '@shared/ipc-contract'

export interface TrayState {
  widgetVisible: boolean
  canMove: boolean
  moving: boolean
  refreshing: boolean
  autoLaunch: AutoLaunchStatus
}

export interface TrayActions {
  toggleWidget(): void
  setMoving(moving: boolean): void
  refresh(): void
  openSettings(): void
  setAutoLaunch(enabled: boolean): void
  quit(): void
}

/** The tray menu as plain data, so it can be tested without a real tray. */
export function trayMenu(
  state: TrayState,
  actions: TrayActions,
  t: TFunction,
): MenuItemConstructorOptions[] {
  return [
    {
      label: state.widgetVisible ? t('tray.hide') : t('tray.show'),
      click: () => actions.toggleWidget(),
    },
    ...(state.canMove
      ? [
          {
            label: t('tray.move'),
            type: 'checkbox' as const,
            checked: state.moving,
            click: () => actions.setMoving(!state.moving),
          },
        ]
      : []),
    { label: t('tray.refresh'), enabled: !state.refreshing, click: () => actions.refresh() },
    { type: 'separator' },
    { label: t('tray.settings'), click: () => actions.openSettings() },
    {
      label: t('general.startAtLogin'),
      type: 'checkbox',
      checked: state.autoLaunch.enabled,
      enabled: state.autoLaunch.supported,
      click: () => actions.setAutoLaunch(!state.autoLaunch.enabled),
    },
    { type: 'separator' },
    { label: t('tray.quit'), click: () => actions.quit() },
  ]
}

/** "Stand-up in 12m", or the app name when nothing is coming up. */
export function trayTooltip(
  state: CalendarState,
  now: number,
  locale: string,
  t: TFunction,
): string {
  const next = findNextEvent(state.events, now)
  if (!next || next.timing.kind !== 'timed') return 'Glance Calendar'
  // Windows cuts tray tooltips off at 127 characters.
  const title = next.title.length > 60 ? `${next.title.slice(0, 59)}…` : next.title
  const countdown = formatCountdown(next.timing.start - now, locale)
  return `${title || t('common.noTitle')} ${countdown ? t('common.in', { duration: countdown }) : t('common.now')}`
}
