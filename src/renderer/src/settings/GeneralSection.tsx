import { useTranslation } from 'react-i18next'
import type { SettingsView } from '@shared/ipc-contract'
import { LANGUAGES, WINDOW_MODES, type Settings, type SettingsPatch } from '@shared/settings'
import { effectiveMode, needsMoveMode } from '@shared/windowMode'

interface Props {
  view: SettingsView
  platform: string
  onChange: (patch: SettingsPatch) => Promise<void>
  onAutoLaunch: (enabled: boolean) => Promise<void>
}

const LANGUAGE_NAMES = { en: 'English', ru: 'Русский', cs: 'Čeština' } as const

const INTERVALS = [5, 15, 30, 60, 120, 360, 720, 1440]

export function GeneralSection({ view, platform, onChange, onAutoLaunch }: Props) {
  const { t } = useTranslation()
  const { settings, windowModes, autoLaunch } = view
  const mode = effectiveMode(settings.windowMode, windowModes)
  const unsupported = WINDOW_MODES.map((m) => windowModes[m]).find((reason) => reason !== null)

  return (
    <section className="section">
      <h2>{t('general.title')}</h2>

      <label className="row">
        <span>{t('general.refresh')}</span>
        <select
          className="input"
          value={settings.refreshMinutes}
          onChange={(e) => void onChange({ refreshMinutes: Number(e.target.value) })}
        >
          {INTERVALS.map((m) => (
            <option key={m} value={m}>
              {m < 60
                ? t('general.everyMinutes', { count: m })
                : t('general.everyHours', { count: m / 60 })}
            </option>
          ))}
        </select>
      </label>

      <div className="row">
        <span id="mode-label">{t('general.window')}</span>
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
              {t(`general.mode.${m}`)}
            </button>
          ))}
        </div>
      </div>
      {unsupported && <p className="notice">{t(`general.unsupported.${unsupported}`)}</p>}
      {needsMoveMode(mode, platform) && <p className="notice">{t('general.moveHint')}</p>}

      <div className="row">
        <span>
          {t('general.startAtLogin')}
          {!autoLaunch.supported && <span className="muted"> {t('general.installedOnly')}</span>}
        </span>
        <label className="switch">
          <input
            type="checkbox"
            checked={autoLaunch.enabled}
            disabled={!autoLaunch.supported}
            onChange={(e) => void onAutoLaunch(e.target.checked)}
            aria-label={t('general.startAtLogin')}
          />
          <span />
        </label>
      </div>

      <label className="row">
        <span>{t('general.language')}</span>
        <select
          className="input"
          value={settings.language}
          onChange={(e) => void onChange({ language: e.target.value as Settings['language'] })}
        >
          {/* Each language is named in itself, so it can be found from any other one. */}
          {LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {language === 'system' ? t('general.systemLanguage') : LANGUAGE_NAMES[language]}
            </option>
          ))}
        </select>
      </label>

      <div className="row">
        <span id="theme-label">{t('general.theme')}</span>
        <div className="segmented" role="radiogroup" aria-labelledby="theme-label">
          {(['system', 'light', 'dark'] as const).map((theme) => (
            <button
              key={theme}
              role="radio"
              aria-checked={settings.theme === theme}
              className={settings.theme === theme ? 'is-active' : ''}
              onClick={() => void onChange({ theme })}
            >
              {t(`general.${theme}`)}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
