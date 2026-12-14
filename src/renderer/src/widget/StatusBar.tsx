import type { CalendarState, FetchErrorKind } from '@shared/calendarState'
import { formatUpdatedAt } from '@shared/format'

const ERROR_TEXT: Record<FetchErrorKind, string> = {
  network: 'no connection',
  timeout: 'timed out',
  http: 'server error',
  'not-ics': 'not an iCal link',
  'too-large': 'file too large',
  'no-url': 'link missing',
}

interface Props {
  state: CalendarState
  now: number
  locale: string
}

/** Last update time, offline badge and per-calendar errors. */
export function StatusBar({ state, now, locale }: Props) {
  // The oldest successful update is the honest "data is as fresh as" time.
  const times = state.calendars.flatMap((c) => (c.lastSuccessAt ? [c.lastSuccessAt] : []))
  const updatedAt = times.length > 0 ? Math.min(...times) : undefined
  const failing = state.calendars.filter((c) => c.error)

  return (
    <footer className="status">
      <div className="status__line">
        {updatedAt ? `Updated ${formatUpdatedAt(updatedAt, now, locale)}` : 'Not loaded yet'}
        {state.offline && <span className="badge">Offline</span>}
      </div>
      {failing.map((c) => (
        <div key={c.id} className="status__error">
          {c.name}: {c.error && ERROR_TEXT[c.error]}
        </div>
      ))}
    </footer>
  )
}
