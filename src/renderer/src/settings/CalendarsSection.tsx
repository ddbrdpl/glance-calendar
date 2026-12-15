import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SettingsView } from '@shared/ipc-contract'
import { pickNextColor } from '@shared/palette'
import type { CalendarConfig } from '@shared/settings'
import { CalendarForm } from './CalendarForm'

interface Props {
  view: SettingsView
  isDemo: boolean
}

/** Which form is open: none, the "add" form, or the edit form of one calendar. */
type Editing = null | { mode: 'add' } | { mode: 'edit'; calendar: CalendarConfig }

export function CalendarsSection({ view, isDemo }: Props) {
  const { t } = useTranslation()
  const { calendars } = view.settings
  const [editing, setEditing] = useState<Editing>(calendars.length === 0 ? { mode: 'add' } : null)

  const remove = async (calendar: CalendarConfig) => {
    if (!confirm(t('settings.confirmRemove', { name: calendar.name }))) return
    await window.api.removeCalendar(calendar.id)
  }

  const toggle = (calendar: CalendarConfig) =>
    window.api.saveCalendar({ ...calendar, enabled: !calendar.enabled })

  return (
    <section className="section">
      <h2>{t('settings.calendars')}</h2>

      {isDemo && <p className="notice">{t('settings.demoNotice')}</p>}
      <ProtectionWarning protection={view.secretProtection} />

      {calendars.length > 0 && (
        <ul className="calendar-list">
          {calendars.map((calendar) =>
            editing?.mode === 'edit' && editing.calendar.id === calendar.id ? (
              <li key={calendar.id} className="calendar-list__form">
                <CalendarForm
                  initial={calendar}
                  maskedUrl={view.maskedUrls[calendar.id]}
                  onDone={() => setEditing(null)}
                />
              </li>
            ) : (
              <li key={calendar.id} className="calendar-row">
                <span className="calendar-row__swatch" style={{ background: calendar.color }} />
                <span className="calendar-row__text">
                  <span className="calendar-row__name">{calendar.name}</span>
                  <span className="calendar-row__url muted">
                    {view.maskedUrls[calendar.id] ??
                      (isDemo ? t('settings.demoFile') : t('settings.linkMissing'))}
                  </span>
                </span>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={calendar.enabled}
                    disabled={isDemo}
                    onChange={() => void toggle(calendar)}
                    aria-label={t('settings.show', { name: calendar.name })}
                  />
                  <span />
                </label>
                {!isDemo && (
                  <>
                    <button
                      className="button button--ghost"
                      onClick={() => setEditing({ mode: 'edit', calendar })}
                    >
                      {t('settings.edit')}
                    </button>
                    <button
                      className="button button--ghost button--danger"
                      onClick={() => void remove(calendar)}
                    >
                      {t('settings.remove')}
                    </button>
                  </>
                )}
              </li>
            ),
          )}
        </ul>
      )}

      {!isDemo &&
        (editing?.mode === 'add' ? (
          <CalendarForm
            initial={{
              name: '',
              color: pickNextColor(calendars.map((c) => c.color)),
              enabled: true,
            }}
            onDone={() => setEditing(null)}
            canCancel={calendars.length > 0}
          />
        ) : (
          <button className="button" onClick={() => setEditing({ mode: 'add' })}>
            + {t('settings.addCalendar')}
          </button>
        ))}

      <LinkHelp />
    </section>
  )
}

function ProtectionWarning({ protection }: { protection: SettingsView['secretProtection'] }) {
  const { t } = useTranslation()
  if (protection === 'os') return null
  return (
    <div className="warning" role="alert">
      <strong>{t('protection.title')}</strong> {t(`protection.${protection}`)}
    </div>
  )
}

function LinkHelp() {
  const { t } = useTranslation()
  return (
    <details className="help">
      <summary>{t('help.title')}</summary>
      <dl>
        <dt>Google Calendar</dt>
        <dd>{t('help.google')}</dd>
        <dt>Outlook.com / Microsoft 365</dt>
        <dd>{t('help.outlook')}</dd>
        <dt>iCloud</dt>
        <dd>{t('help.icloud')}</dd>
      </dl>
      <p className="muted">{t('help.privacy')}</p>
    </details>
  )
}
