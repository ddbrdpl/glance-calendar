import type { Settings, SettingsPatch } from '@shared/settings'

interface Props {
  settings: Settings
  onChange: (patch: SettingsPatch) => Promise<void>
}

const INTERVALS = [5, 15, 30, 60, 120, 360, 720, 1440]

function intervalLabel(minutes: number): string {
  if (minutes < 60) return `Every ${minutes} minutes`
  const hours = minutes / 60
  return hours === 1 ? 'Every hour' : `Every ${hours} hours`
}

export function GeneralSection({ settings, onChange }: Props) {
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
