import type { AgendaItem } from '@shared/core/agenda'
import { eventInterval } from '@shared/core/time'
import type { LocalDate } from '@shared/core/types'
import type { MarkEvent } from '@shared/eventMarks'
import { eventTimeLabel, type EventTimeLabel } from '@shared/format'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'

interface Props {
  title: string
  day: LocalDate
  items: AgendaItem[]
  mark: MarkEvent
  now: number
  locale: string
  emptyText: string
  /** Fade finished events. Off when browsing: a whole past day would be hard to read. */
  dimPast?: boolean
}

function timeText(label: EventTimeLabel, t: TFunction): string {
  switch (label.kind) {
    case 'allDay':
      return t('common.allDay')
    case 'range':
      return label.text
    case 'from':
      return t('widget.from', { time: label.time })
    case 'until':
      return t('widget.until', { time: label.time })
  }
}

/** How far through the event we are, 0–100, for the progress bar of the current event. */
function progress(item: AgendaItem, now: number): number {
  const { start, end } = eventInterval(item.event)
  if (end <= start) return 100
  return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100))
}

export function DaySection({
  title,
  day,
  items,
  mark,
  now,
  locale,
  emptyText,
  dimPast = true,
}: Props) {
  const { t } = useTranslation()
  return (
    <section className={dimPast ? 'day day--dim-past' : 'day'} aria-label={title}>
      <h2 className="day__title">{title}</h2>
      {items.length === 0 ? (
        <p className="day__empty muted">{emptyText}</p>
      ) : (
        <ul className="events">
          {items.map((item) => {
            const { bar, dot, label } = mark(item.event)
            return (
              <li
                key={item.event.id}
                className={`event event--${item.status}`}
                title={label || undefined}
              >
                <span className="event__bar" style={bar ? { background: bar } : undefined} />
                <span className="event__time">
                  {timeText(eventTimeLabel(item.event, day, locale), t)}
                </span>
                <span className="event__body">
                  <span className="event__line">
                    <span className="event__title">{item.event.title || t('common.noTitle')}</span>
                    {dot && <span className="dot dot--small" style={{ background: dot }} />}
                  </span>
                  {item.event.location && (
                    <span className="event__location">{item.event.location}</span>
                  )}
                </span>
                {item.status === 'current' && item.event.timing.kind === 'timed' && (
                  <span className="event__progress" style={{ width: `${progress(item, now)}%` }} />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
