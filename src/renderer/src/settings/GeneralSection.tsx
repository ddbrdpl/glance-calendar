import type { SettingsView } from '@shared/ipc-contract'
import { WINDOW_MODES, type SettingsPatch, type WindowMode } from '@shared/settings'
import { effectiveMode, needsMoveMode, type UnsupportedReason } from '@shared/windowMode'

interface Props {
  view: SettingsView
  platform: string
  onChange: (patch: SettingsPatch) => Promise<void>
  onAutoLaunch: (enabled: boolean) => Promise<void>
}

const MODE_TEXT: Record<WindowMode, string> = {
  desktop: 'On desktop',
  onTop: 'Always on top',
  normal: 'Normal window',
}

const UNSUPPORTED_TEXT: Record<UnsupportedReason, string> = {
  wayland:
    'Wayland does not let apps choose their place among other windows, so the widget is a normal window here. On an X11 session all modes are available.',
  'native-unavailable':
    'Desktop mode could not be started on this computer, so the widget is a normal window.',
}

const INTERVALS = [5, 15, 30, 60, 120, 360, 720, 1440]

function intervalLabel(minutes: number): string {
  if (minutes < 60) return `Every ${minutes} minutes`
  const hours = minutes / 60
  return hours === 1 ? 'Every hour' : `Every ${hours} hours`
}

export function GeneralSection({ view, platform, onChange, onAutoLaunch }: Props) {
  const { settings, windowModes, autoLaunch } = view
  const mode = effectiveMode(settings.windowMode, windowModes)
  const unsupported = WINDOW_MODES.map((m) => windowModes[m]).find((reason) => reason !== null)

  return (
    <section className="section">
      <h2>General</h2>

      <label className="row">
        <span>Refresh</span>
        <select
          className="input"
          value={settings.refreshMinutes}
          onChange={(e) => void onChange({ refreshMinutes: Number(e.target.value) })}
        >
          {INTERVALS.map((m) => (
            <option key={m} value={m}>
              {intervalLabel(m)}
            </option>
          ))}
        </select>
      </label>

      <div className="row">
        <span id="mode-label">Widget window</span>
        <div className="segmented" role="radiogroup" aria-labelledby="mode-label">
          {WINDOW_MODES.map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={mode === m}
              className={mode === m ? 'is-active' : ''}
              disabled={windowModes[m] !== null}
              onClick={() => void onChange({ windowMode: m })}
            >
              {MODE_TEXT[m]}
            </button>
          ))}
        </div>
      </div>
      {unsupported && <p className="notice">{UNSUPPORTED_TEXT[unsupported]}</p>}
      {needsMoveMode(mode, platform) && (
        <p className="notice">
          On the desktop the widget may not react to the mouse. To move it, choose “Move widget” in
          the tray menu.
        </p>
      )}

      <div className="row">
        <span>
          Start at login
          {!autoLaunch.supported && <span className="muted"> (installed app only)</span>}
        </span>
        <label className="switch">
          <input
            type="checkbox"
            checked={autoLaunch.enabled}
            disabled={!autoLaunch.supported}
            onChange={(e) => void onAutoLaunch(e.target.checked)}
            aria-label="Start at login"
          />
          <span />
        </label>
      </div>

      <div className="row">
        <span id="theme-label">Theme</span>
        <div className="segmented" role="radiogroup" aria-labelledby="theme-label">
          {(['system', 'light', 'dark'] as const).map((theme) => (
            <button
              key={theme}
              role="radio"
              aria-checked={settings.theme === theme}
              className={settings.theme === theme ? 'is-active' : ''}
              onClick={() => void onChange({ theme })}
            >
              {theme === 'system' ? 'System' : theme === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
