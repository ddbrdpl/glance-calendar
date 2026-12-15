import { buildAgenda } from '@shared/core/agenda'
import { selectKeySchedule } from '@shared/core/keyEvents'
import { addDays, toLocalDate } from '@shared/core/time'
import type { Settings } from '@shared/settings'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useCalendarState } from '../hooks/useBridge'
import { useLocale } from '../hooks/useLocale'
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
export function Widget({ settings }: { settings: Settings }) {
  const { t } = useTranslation()
  const state = useCalendarState()
  const now = useNow()
  const locale = useLocale()

  const colors = useMemo(
    () => new Map(state?.calendars.map((c) => [c.id, c.color]) ?? []),
    [state?.calendars],
  )

  if (!state) return <div className="widget widget--loading">{t('common.loading')}</div>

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
          <p className="empty__title">{t('widget.noCalendars')}</p>
          <p className="muted">{t('widget.noCalendarsHint')}</p>
          <button className="empty__button" onClick={() => void window.api.openSettings()}>
            {t('widget.openSettings')}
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
              title={t('widget.today')}
              day={today}
              items={agenda.today}
              colors={colors}
              now={now}
              locale={locale}
              emptyText={t('widget.nothingToday')}
            />
            <DaySection
              title={t('widget.tomorrow')}
              day={addDays(today, 1)}
              items={agenda.tomorrow}
              colors={colors}
              now={now}
              locale={locale}
              emptyText={t('widget.nothingTomorrow')}
            />
          </div>
        </>
      )}

      <StatusBar state={state} now={now} locale={locale} />
    </div>
  )
}
