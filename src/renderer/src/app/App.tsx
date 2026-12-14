import { useEffect, useState } from 'react'
import type { CalendarState } from '@shared/calendarState'
import { buildAgenda } from '@shared/core/agenda'
import type { AppInfo } from '@shared/ipc-contract'
import { useNow } from '../hooks/useNow'

/**
 * Temporary diagnostic view for stage 2: proves the data pipeline end to end.
 * Replaced by the real widget in stage 3.
 */
export function App() {
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [state, setState] = useState<CalendarState | null>(null)
  const now = useNow()

  useEffect(() => {
    void window.api.getAppInfo().then(setInfo)
    void window.api.getCalendarState().then(setState)
    return window.api.onCalendarState(setState)
  }, [])

  const agenda = state ? buildAgenda(state.events, now) : null

  return (
    <main className="app">
      <h1>Glance Calendar</h1>
      {info && (
        <p className="muted">
          v{info.version} · {info.platform}
          {info.isDemo && ' · demo'}
        </p>
      )}
      {state && (
        <p className="muted">
          {state.events.length} events · {state.calendars.length} calendars
          {state.refreshing && ' · refreshing…'}
          {state.offline && ' · offline'}
        </p>
      )}
      <ul>
        {agenda?.today.map(({ event, status }) => (
          <li key={event.id} className={status}>
            {event.title}
          </li>
        ))}
      </ul>
      <button onClick={() => void window.api.refreshCalendars()}>Refresh</button>
    </main>
  )
}
