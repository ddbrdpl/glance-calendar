import { access, mkdir, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import type { AutoLaunchStatus } from '@shared/ipc-contract'
import { desktopEntry } from './desktopEntry'

const linuxEntryPath = (): string =>
  join(
    process.env['XDG_CONFIG_HOME'] || join(homedir(), '.config'),
    'autostart',
    'glance-calendar.desktop',
  )

/**
 * Start at login. The operating system is the single source of truth: the state is
 * read from it, never copied into settings.json, because the user can also change it
 * in Task Manager or System Settings and the two would drift apart.
 *
 * Electron covers Windows and macOS; on Linux we write an XDG autostart entry.
 */
export class AutoLaunch {
  private readonly listeners = new Set<() => void>()

  /** Off in development and demo mode, which would register the wrong executable or profile. */
  constructor(private readonly supported: boolean) {}

  async status(): Promise<AutoLaunchStatus> {
    if (!this.supported) return { supported: false, enabled: false }
    if (process.platform === 'linux') {
      const enabled = await access(linuxEntryPath()).then(
        () => true,
        () => false,
      )
      return { supported: true, enabled }
    }
    const login = app.getLoginItemSettings()
    // On Windows the entry can exist but be switched off in Task Manager.
    const enabled =
      process.platform === 'win32' ? login.executableWillLaunchAtLogin : login.openAtLogin
    return { supported: true, enabled }
  }

  async set(enabled: boolean): Promise<void> {
    if (!this.supported) return
    if (process.platform === 'linux') {
      const path = linuxEntryPath()
      if (enabled) {
        await mkdir(dirname(path), { recursive: true })
        // Inside an AppImage, execPath is a temporary mount; APPIMAGE is the real file.
        await writeFile(path, desktopEntry(process.env['APPIMAGE'] ?? process.execPath), 'utf8')
      } else {
        await rm(path, { force: true })
      }
    } else {
      app.setLoginItemSettings({ openAtLogin: enabled })
    }
    for (const listener of this.listeners) listener()
  }

  onChange(listener: () => void): void {
    this.listeners.add(listener)
  }
}
