import { useAppInfo, useSettingsView } from '../hooks/useBridge'
import { CalendarsSection } from './CalendarsSection'
import { GeneralSection } from './GeneralSection'
import { KeywordsSection } from './KeywordsSection'
import './settings.css'

/**
 * The settings window. Simple settings save as soon as they change (like OS
 * settings); adding or editing a calendar has an explicit Save because it
 * involves checking the link first.
 */
export function SettingsView() {
  const [view, setView] = useSettingsView()
  const info = useAppInfo()

  if (!view || !info) return <div className="settings settings--loading">Loading…</div>

  const firstRun = view.settings.calendars.length === 0
  const update = async (patch: Parameters<typeof window.api.updateSettings>[0]) =>
    setView(await window.api.updateSettings(patch))

  return (
    <div className="settings">
      <header className="settings__header">
        <h1>{firstRun ? 'Welcome to Glance Calendar' : 'Settings'}</h1>
        {firstRun && (
          <p className="muted">
            Add a calendar to get started. Paste its secret iCal (.ics) address — the widget only
            reads it, and the link stays encrypted on this computer.
          </p>
        )}
      </header>

      <CalendarsSection view={view} isDemo={info.isDemo} />
      <KeywordsSection
        keywords={view.settings.keywords}
        onChange={(k) => update({ keywords: k })}
      />
      <GeneralSection
        view={view}
        platform={info.platform}
        onChange={update}
        onAutoLaunch={async (enabled) => setView(await window.api.setAutoLaunch(enabled))}
      />

      <footer className="settings__footer muted">
        Glance Calendar v{info.version}
        {info.isDemo && ' · demo mode'}
      </footer>
    </div>
  )
}
