import { useId, useState, type FormEvent } from 'react'
import type { TestUrlResult } from '@shared/calendarState'
import { CALENDAR_COLORS } from '@shared/palette'
import { CalendarUrlSchema } from '@shared/settings'
import { ERROR_TEXT } from '../ui/errorText'

interface Props {
  /** With an id: edit that calendar. Without: add a new one. */
  initial: { id?: string; name: string; color: string; enabled: boolean }
  /** Shown instead of the link when editing; the real link never reaches the renderer. */
  maskedUrl?: string | undefined
  onDone: () => void
  canCancel?: boolean
}

type Check = { state: 'idle' } | { state: 'checking' } | { state: 'done'; result: TestUrlResult }

/**
 * Add or edit a calendar. On save the link is checked first; if the check fails
 * the user sees why and may still save (e.g. while offline).
 */
export function CalendarForm({ initial, maskedUrl, onDone, canCancel = true }: Props) {
  const isNew = initial.id === undefined
  const [name, setName] = useState(initial.name)
  const [color, setColor] = useState(initial.color)
  const [url, setUrl] = useState('')
  const [check, setCheck] = useState<Check>({ state: 'idle' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fieldId = useId()

  const trimmedUrl = url.trim()
  const urlValid = trimmedUrl === '' || CalendarUrlSchema.safeParse(trimmedUrl).success
  const needsUrl = isNew && trimmedUrl === ''
  const checkFailed = check.state === 'done' && !check.result.ok

  const runCheck = async (): Promise<TestUrlResult> => {
    setCheck({ state: 'checking' })
    const result = await window.api.testCalendarUrl(trimmedUrl)
    setCheck({ state: 'done', result })
    return result
  }

  const save = async (force: boolean) => {
    setError(null)
    if (!name.trim()) return setError('Please enter a name.')
    if (needsUrl) return setError('Please paste the calendar link.')
    if (!urlValid) return setError('This does not look like a web link.')

    if (trimmedUrl && !force) {
      const result = check.state === 'done' ? check.result : await runCheck()
      if (!result.ok) return
    }

    setSaving(true)
    try {
      await window.api.saveCalendar({
        ...(initial.id ? { id: initial.id } : {}),
        name: name.trim(),
        color,
        enabled: initial.enabled,
        ...(trimmedUrl ? { url: trimmedUrl } : {}),
      })
      onDone()
    } catch {
      setError('Could not save the calendar. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    void save(false)
  }

  return (
    <form className="calendar-form" onSubmit={onSubmit} noValidate>
      <label className="field" htmlFor={`${fieldId}-url`}>
        <span className="field__label">{isNew ? 'iCal link' : 'Replace link (optional)'}</span>
        <input
          id={`${fieldId}-url`}
          className="input"
          type="url"
          value={url}
          placeholder={maskedUrl ?? 'https://… or webcal://…'}
          autoComplete="off"
          spellCheck={false}
          autoFocus={isNew}
          onChange={(e) => {
            setUrl(e.target.value)
            setCheck({ state: 'idle' })
          }}
        />
      </label>
      {!urlValid && <p className="field__error">This does not look like a web link.</p>}
      {check.state === 'checking' && <p className="muted">Checking the link…</p>}
      {check.state === 'done' &&
        (check.result.ok ? (
          <p className="field__ok">Link works: {check.result.eventCount} events found.</p>
        ) : (
          <p className="field__error">
            Could not load this link: {ERROR_TEXT[check.result.error]}.
          </p>
        ))}

      <label className="field" htmlFor={`${fieldId}-name`}>
        <span className="field__label">Name</span>
        <input
          id={`${fieldId}-name`}
          className="input"
          value={name}
          maxLength={60}
          placeholder="Work, Family…"
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <fieldset className="field">
        <legend className="field__label">Color</legend>
        <div className="swatches">
          {CALENDAR_COLORS.map((c) => (
            <label key={c} className="swatch" style={{ background: c }} title={c}>
              <input
                type="radio"
                name={`${fieldId}-color`}
                value={c}
                checked={color === c}
                onChange={() => setColor(c)}
                aria-label={c}
              />
            </label>
          ))}
        </div>
      </fieldset>

      {error && <p className="field__error">{error}</p>}

      <div className="form-actions">
        {canCancel && (
          <button type="button" className="button button--ghost" onClick={onDone}>
            Cancel
          </button>
        )}
        {trimmedUrl && urlValid && check.state === 'idle' && (
          <button type="button" className="button button--ghost" onClick={() => void runCheck()}>
            Test link
          </button>
        )}
        {checkFailed ? (
          <button
            type="button"
            className="button"
            disabled={saving}
            onClick={() => void save(true)}
          >
            Save anyway
          </button>
        ) : (
          <button
            type="submit"
            className="button button--primary"
            disabled={saving || check.state === 'checking'}
          >
            {isNew ? 'Add calendar' : 'Save'}
          </button>
        )}
      </div>
    </form>
  )
}
