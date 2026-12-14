import { useState } from 'react'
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
  const { calendars } = view.settings
  const [editing, setEditing] = useState<Editing>(calendars.length === 0 ? { mode: 'add' } : null)

  const remove = async (calendar: CalendarConfig) => {
    if (!confirm(`Remove "${calendar.name}"? Its link and cached events will be deleted.`)) return
    await window.api.removeCalendar(calendar.id)
  }

  const toggle = (calendar: CalendarConfig) =>
    window.api.saveCalendar({ ...calendar, enabled: !calendar.enabled })

  return (
    <section className="section">
      <h2>Calendars</h2>

      {isDemo && (
        <p className="notice">
          Demo mode: calendars come from bundled sample files and cannot be added or changed.
        </p>
      )}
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
                      (isDemo ? 'bundled demo file' : 'link missing')}
                  </span>
                </span>
                <label className="switch" title={calendar.enabled ? 'Shown' : 'Hidden'}>
                  <input
                    type="checkbox"
                    checked={calendar.enabled}
                    disabled={isDemo}
                    onChange={() => void toggle(calendar)}
                    aria-label={`Show ${calendar.name}`}
                  />
                  <span />
                </label>
                {!isDemo && (
                  <>
                    <button
                      className="button button--ghost"
                      onClick={() => setEditing({ mode: 'edit', calendar })}
                    >
                      Edit
                    </button>
                    <button
                      className="button button--ghost button--danger"
                      onClick={() => void remove(calendar)}
                    >
                      Remove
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
            + Add calendar
          </button>
        ))}

      <LinkHelp />
    </section>
  )
}

function ProtectionWarning({ protection }: { protection: SettingsView['secretProtection'] }) {
  if (protection === 'os') return null
  return (
    <div className="warning" role="alert">
      <strong>Calendar links are stored without encryption.</strong>{' '}
      {protection === 'basic_text'
        ? 'No system keyring was found (on Linux this needs GNOME Keyring or KWallet), so anyone with access to your user folder can read them. Install a keyring and restart the app to protect them.'
        : 'Your system does not provide encryption for app data, so anyone with access to your user folder can read them.'}
    </div>
  )
}

function LinkHelp() {
  return (
    <details className="help">
      <summary>Where do I find my iCal link?</summary>
      <dl>
        <dt>Google Calendar</dt>
        <dd>
          On the web: Settings → your calendar under “Settings for my calendars” → “Integrate
          calendar” → <em>Secret address in iCal format</em>.
        </dd>
        <dt>Outlook.com / Microsoft 365</dt>
        <dd>
          Settings → Calendar → Shared calendars → <em>Publish a calendar</em> → choose a calendar
          and “Can view all details” → Publish → copy the <em>ICS</em> link.
        </dd>
        <dt>iCloud</dt>
        <dd>
          In the Calendar app or on iCloud.com: share the calendar, turn on <em>Public Calendar</em>
          , and copy the link (it starts with webcal://).
        </dd>
      </dl>
      <p className="muted">
        Anyone who has such a link can read the calendar. Glance Calendar keeps it on this computer
        only.
      </p>
    </details>
  )
}
