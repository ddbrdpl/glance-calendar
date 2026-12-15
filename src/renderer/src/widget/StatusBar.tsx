import type { CalendarState } from '@shared/calendarState'
import { formatUpdatedAt } from '@shared/format'
import { useTranslation } from 'react-i18next'

interface Props {
  state: CalendarState
  now: number
  locale: string
}

/** Last update time, offline badge and per-calendar errors. */
export function StatusBar({ state, now, locale }: Props) {
  const { t } = useTranslation()
  // The oldest successful update is the honest "data is as fresh as" time.
  const times = state.calendars.flatMap((c) => (c.lastSuccessAt ? [c.lastSuccessAt] : []))
  const updatedAt = times.length > 0 ? Math.min(...times) : undefined
  const failing = state.calendars.filter((c) => c.error)

  return (
    <footer className="status">
      <div className="status__line">
        {updatedAt
          ? t('widget.updated', { time: formatUpdatedAt(updatedAt, now, locale) })
          : t('widget.notLoaded')}
        {state.offline && <span className="badge">{t('widget.offline')}</span>}
      </div>
      {failing.map((c) => (
        <div key={c.id} className="status__error">
          {c.name}: {c.error && t(`error.${c.error}`)}
        </div>
      ))}
    </footer>
  )
}
