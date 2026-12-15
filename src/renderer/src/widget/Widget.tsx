import { buildAgenda } from '@shared/core/agenda'
import { selectKeySchedule } from '@shared/core/keyEvents'
import { addDays, toLocalDate } from '@shared/core/time'
import { useMemo } from 'react'
import { useCalendarState, useLocale, useSettings } from '../hooks/useBridge'
import { useNow } from '../hooks/useNow'
import { DaySection } from './DaySection'
import { Header } from './Header'
import { KeyScheduleCard } from './KeyScheduleCard'
import { NextEventCard } from './NextEventCard'
import { StatusBar } from './StatusBar'
import './widget.css'

/**
 * The widget screen. All decisions about *what* to show come from the pure
 * functions in shared/core; components only decide *how* it looks.
 */
export function Widget() {
  const state = useCalendarState()
  const settings = useSettings()
  const now = useNow()
  const locale = useLocale()

  const colors = useMemo(
    () => new Map(state?.calendars.map((c) => [c.id, c.color]) ?? []),
    [state?.calendars],
  )

  if (!state || !settings) return <div className="widget widget--loading">Loading…</div>

  const today = toLocalDate(now)
  const agenda = buildAgenda(state.events, now)
  const schedule = selectKeySchedule(state.events, settings.keywords, today)
  const refresh = () => void window.api.refreshCalendars()

  return (
    <div className="widget">
      <Header
        now={now}
        locale={locale}
        refreshing={state.refreshing}
        onRefresh={refresh}
        onSettings={() => void window.api.openSettings()}
      />

      {state.calendars.length === 0 ? (
        <div className="empty">
          <p className="empty__title">No calendars yet</p>
          <p className="muted">Add an iCal (.ics) link to see your events here.</p>
          <button className="empty__button" onClick={() => void window.api.openSettings()}>
            Open settings
          </button>
        </div>
      ) : (
        <>
          <KeyScheduleCard schedule={schedule} locale={locale} />
          <NextEventCard
            event={agenda.next}
            color={agenda.next ? colors.get(agenda.next.calendarId) : undefined}
            now={now}
            locale={locale}
          />
          <div className="scroll">
            <DaySection
              title="Today"
              day={today}
              items={agenda.today}
              colors={colors}
              now={now}
              locale={locale}
              emptyText="Nothing today"
            />
            <DaySection
              title="Tomorrow"
              day={addDays(today, 1)}
              items={agenda.tomorrow}
              colors={colors}
              now={now}
              locale={locale}
              emptyText="Nothing tomorrow"
            />
          </div>
        </>
      )}

      <StatusBar state={state} now={now} locale={locale} />
    </div>
  )
}
