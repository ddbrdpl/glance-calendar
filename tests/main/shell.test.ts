import { describe, expect, it, vi } from 'vitest'
import { createI18n } from '../../src/shared/i18n'
import { desktopEntry } from '../../src/main/desktopEntry'
import { trayMenu, trayTooltip, type TrayActions } from '../../src/main/trayMenu'
import { at, timed } from '../helpers'

const { t } = createI18n('en')

const actions = (): TrayActions => ({
  toggleWidget: vi.fn(),
  setMoving: vi.fn(),
  refresh: vi.fn(),
  openSettings: vi.fn(),
  setAutoLaunch: vi.fn(),
  quit: vi.fn(),
})
const state = {
  widgetVisible: true,
  canMove: false,
  moving: false,
  refreshing: false,
  autoLaunch: { supported: true, enabled: false },
}
const labels = (s: Partial<typeof state>) =>
  trayMenu({ ...state, ...s }, actions(), t).flatMap((i) => i.label ?? [])

describe('trayMenu', () => {
  it('reflects the widget visibility', () => {
    expect(labels({})[0]).toBe('Hide widget')
    expect(labels({ widgetVisible: false })[0]).toBe('Show widget')
  })

  it('offers "Move widget" only where the window ignores the mouse', () => {
    expect(labels({})).not.toContain('Move widget')
    expect(labels({ canMove: true })).toContain('Move widget')
  })

  it('disables start at login when it is not supported', () => {
    const menu = trayMenu(
      { ...state, autoLaunch: { supported: false, enabled: false } },
      actions(),
      t,
    )
    expect(menu.find((i) => i.label === 'Start at login')?.enabled).toBe(false)
  })
})

describe('trayTooltip', () => {
  const calendar = { events: [], calendars: [], refreshing: false, offline: false }
  const now = at('2026-03-10T08:48')

  it('shows the next event with a countdown', () => {
    const events = [timed('Stand-up', '2026-03-10T09:00', '2026-03-10T09:15')]
    expect(trayTooltip({ ...calendar, events }, now, 'en', t)).toBe('Stand-up in 12m')
  })

  it('is translated', () => {
    const events = [timed('Планёрка', '2026-03-10T09:00', '2026-03-10T09:15')]
    const tooltip = trayTooltip({ ...calendar, events }, now, 'ru', createI18n('ru').t)
    expect(tooltip).toBe('Планёрка через 12 мин')
  })

  it('falls back to the app name and shortens long titles', () => {
    expect(trayTooltip(calendar, now, 'en', t)).toBe('Glance Calendar')
    const events = [timed('x'.repeat(300), '2026-03-10T09:00', '2026-03-10T09:15')]
    expect(trayTooltip({ ...calendar, events }, now, 'en', t).length).toBeLessThan(127)
  })
})

describe('desktopEntry', () => {
  it('quotes paths with spaces', () => {
    expect(desktopEntry('/opt/Glance Calendar/app')).toContain('Exec="/opt/Glance Calendar/app"\n')
  })

  it('escapes characters that are special in Exec', () => {
    expect(desktopEntry('/a/100%/b')).toContain('Exec="/a/100%%/b"')
    expect(desktopEntry('/a/$x')).toContain('Exec="/a/\\\\$x"')
  })
})
