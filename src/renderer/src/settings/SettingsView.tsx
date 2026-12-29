import { useTranslation } from 'react-i18next'
import { useAppInfo, useSettingsView } from '../hooks/useBridge'
import { CalendarsSection } from './CalendarsSection'
import { CategoriesSection } from './CategoriesSection'
import { GeneralSection } from './GeneralSection'
import { HoursSection } from './HoursSection'
import { KeywordsSection } from './KeywordsSection'
import './settings.css'

/**
 * The settings window. Simple settings save as soon as they change (like OS
 * settings); adding or editing a calendar has an explicit Save because it
 * involves checking the link first.
 */
export function SettingsView() {
  const { t } = useTranslation()
  const [view, setView] = useSettingsView()
  const info = useAppInfo()

  if (!view || !info) return <div className="settings settings--loading">{t('common.loading')}</div>

  const firstRun = view.settings.calendars.length === 0
  const update = async (patch: Parameters<typeof window.api.updateSettings>[0]) =>
    setView(await window.api.updateSettings(patch))

  return (
    <div className="settings">
      <header className="settings__header">
        <h1>{firstRun ? t('settings.welcome') : t('common.settings')}</h1>
        {firstRun && <p className="muted">{t('settings.welcomeText')}</p>}
      </header>

      <CalendarsSection view={view} isDemo={info.isDemo} />
      <KeywordsSection settings={view.settings} onChange={update} />
      <CategoriesSection settings={view.settings} onChange={update} />
      <HoursSection settings={view.settings} onChange={update} />
      <GeneralSection
        view={view}
        platform={info.platform}
        onChange={update}
        onAutoLaunch={async (enabled) => setView(await window.api.setAutoLaunch(enabled))}
      />

      <footer className="settings__footer muted">
        Glance Calendar v{info.version}
        {info.isDemo && ` · ${t('settings.demoMode')}`}
      </footer>
    </div>
  )
}
