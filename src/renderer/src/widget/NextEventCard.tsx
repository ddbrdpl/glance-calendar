import { addDays, toLocalDate } from '@shared/core/time'
import type { CalendarEvent } from '@shared/core/types'
import { formatCountdown, formatTime, formatTimeRange, formatWeekdayTime } from '@shared/format'

interface Props {
  event: CalendarEvent | null
  color: string | undefined
  now: number
  locale: string
}

function whenLabel(start: number, end: number, now: number, locale: string): string {
  const day = toLocalDate(start)
  const today = toLocalDate(now)
  if (day === today) return formatTimeRange({ start, end }, locale)
  if (day === addDays(today, 1)) return `Tomorrow, ${formatTime(start, locale)}`
  return formatWeekdayTime(start, locale)
}

export function NextEventCard({ event, color, now, locale }: Props) {
  if (!event || event.timing.kind !== 'timed') {
    return (
      <section className="next-card next-card--empty" aria-label="Next event">
        <span className="next-card__label">Next</span>
        <span className="muted">No upcoming events</span>
      </section>
    )
  }

  const { start, end } = event.timing
  const countdown = formatCountdown(start - now, locale)

  return (
    <section className="next-card" aria-label="Next event">
      <div className="next-card__top">
        <span className="next-card__label">Next</span>
        <span className="chip">{countdown ? `in ${countdown}` : 'now'}</span>
      </div>
      <div className="next-card__title">
        <span className="dot" style={{ background: color }} />
        {event.title || '(No title)'}
      </div>
      <div className="next-card__when muted">
        {whenLabel(start, end, now, locale)}
        {event.location && ` · ${event.location}`}
      </div>
    </section>
  )
}
