import { buildAgenda } from '@shared/core/agenda'
import { selectDay, shownDay, stepDay, type SelectedDay } from '@shared/core/dayNavigation'
import { selectKeySchedule } from '@shared/core/keyEvents'
import { addDays, toLocalDate } from '@shared/core/time'
import { createEventMarker } from '@shared/eventMarks'
import type { Settings } from '@shared/settings'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCalendarState } from '../hooks/useBridge'
import { useDayEvents } from '../hooks/useDayEvents'
import { useLocale } from '../hooks/useLocale'
import { useNow } from '../hooks/useNow'
import { CategoriesHint } from './CategoriesHint'
import { DaySection } from './DaySection'
import { Header } from './Header'
import { HoursCard } from './HoursCard'
import { KeyScheduleCard } from './KeyScheduleCard'
import { NextEventCard } from './NextEventCard'
import { OtherDay } from './OtherDay'
import { StatusBar } from './StatusBar'
import './widget.css'

/**
 * The widget screen. All decisions about *what* to show come from the pure
 * functions in shared/core; components only decide *how* it looks.
 */
export function Widget({ settings }: { settings: Settings }) {
  const { t } = useTranslation()
  const state = useCalendarState()
  const now = useNow()
  const locale = useLocale()
  const today = toLocalDate(now)

  const [storedDay, setSelected] = useState<SelectedDay>(null)
  // A browsed day can become today while it is open; from then on it follows the date again.
  const selected = storedDay && selectDay(storedDay, today)
  if (selected !== storedDay) setSelected(selected)
  const dayEvents = useDayEvents(selected, state)

  const mark = useMemo(
    () => createEventMarker(settings, state?.calendars ?? []),
    [settings, state?.calendars],
  )

  if (!state) return <div className="widget widget--loading">{t('common.loading')}</div>

  const agenda = buildAgenda(state.events, now)
  const schedule = selectKeySchedule(state.events, settings.keywords, today)
  const refresh = () => void window.api.refreshCalendars()

  return (
    <div className="widget">
      <Header
        day={shownDay(selected, today)}
        isToday={selected === null}
        locale={locale}
        refreshing={state.refreshing}
        canBrowse={state.calendars.length > 0}
        onStep={(days) => setSelected((current) => stepDay(current, today, days))}
        onToday={() => setSelected(null)}
        onRefresh={refresh}
        onSettings={() => void window.api.openSettings()}
      />

      {state.calendars.length === 0 ? (
        <div className="empty">
          <p className="empty__title">{t('widget.noCalendars')}</p>
          <p className="muted">{t('widget.noCalendarsHint')}</p>
          <button className="empty__button" onClick={() => void window.api.openSettings()}>
            {t('widget.openSettings')}
          </button>
        </div>
      ) : selected !== null ? (
        <OtherDay
          day={selected}
          today={today}
          events={dayEvents}
          keywords={settings.keywords}
          mark={mark}
          now={now}
          locale={locale}
        />
      ) : (
        <>
          <KeyScheduleCard label={t('widget.workToday')} schedule={schedule} locale={locale} />
          <NextEventCard event={agenda.next} mark={mark} now={now} locale={locale} />
          <HoursCard events={state.events} settings={settings} now={now} locale={locale} />
          <div className="scroll">
            <DaySection
              title={t('widget.today')}
              day={today}
              items={agenda.today}
              mark={mark}
              now={now}
              locale={locale}
              emptyText={t('widget.nothingToday')}
            />
            <DaySection
              title={t('widget.tomorrow')}
              day={addDays(today, 1)}
              items={agenda.tomorrow}
              mark={mark}
              now={now}
              locale={locale}
              emptyText={t('widget.nothingTomorrow')}
            />
          </div>
          {settings.categories === null && <CategoriesHint />}
        </>
      )}

      <StatusBar state={state} now={now} locale={locale} />
    </div>
  )
}
