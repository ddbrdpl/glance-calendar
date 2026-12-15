import { addDays, toLocalDate } from '@shared/core/time'
import type { CalendarEvent } from '@shared/core/types'
import { formatCountdown, formatTime, formatTimeRange, formatWeekdayTime } from '@shared/format'
import { useTranslation } from 'react-i18next'

interface Props {
  event: CalendarEvent | null
  color: string | undefined
  now: number
  locale: string
}

export function NextEventCard({ event, color, now, locale }: Props) {
  const { t } = useTranslation()

  if (!event || event.timing.kind !== 'timed') {
    return (
      <section className="next-card next-card--empty" aria-label={t('widget.next')}>
        <span className="next-card__label">{t('widget.next')}</span>
        <span className="muted">{t('widget.noUpcoming')}</span>
      </section>
    )
  }

  const { start } = event.timing
  const countdown = formatCountdown(start - now, locale)

  const day = toLocalDate(start)
  const today = toLocalDate(now)
  let when = formatWeekdayTime(start, locale)
  if (day === today) when = formatTimeRange(event.timing, locale)
  else if (day === addDays(today, 1)) {
    when = t('widget.tomorrowAt', { time: formatTime(start, locale) })
  }

  return (
    <section className="next-card" aria-label={t('widget.next')}>
      <div className="next-card__top">
        <span className="next-card__label">{t('widget.next')}</span>
        <span className="chip">
          {countdown ? t('common.in', { duration: countdown }) : t('common.now')}
        </span>
      </div>
      <div className="next-card__title">
        <span className="dot" style={{ background: color }} />
        {event.title || t('common.noTitle')}
      </div>
      <div className="next-card__when muted">
        {when}
        {event.location && ` · ${event.location}`}
      </div>
    </section>
  )
}
