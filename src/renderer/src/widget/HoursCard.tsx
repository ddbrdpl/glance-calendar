import type { CalendarEvent } from '@shared/core/types'
import { buildCategoryRules } from '@shared/core/categories'
import { sumHours } from '@shared/core/hours'
import { monthToDate } from '@shared/core/time'
import { formatDayMonth, formatHours } from '@shared/format'
import type { Settings } from '@shared/settings'
import { useTranslation } from 'react-i18next'

interface Props {
  events: readonly CalendarEvent[]
  settings: Settings
  now: number
  locale: string
}

/** "Since 1 December: Work 62h · Study 18h". Hidden while there is nothing to show. */
export function HoursCard({ events, settings, now, locale }: Props) {
  const { t } = useTranslation()
  if (!settings.showHours) return null

  const range = monthToDate(now)
  // The sums cover every category: hiding one must not move its events to another.
  const totals = new Map(
    sumHours(events, buildCategoryRules(settings), range).map((h) => [h.categoryId, h.ms]),
  )
  const items = (settings.categories ?? []).flatMap((category) => {
    const text = category.inTotals && formatHours(totals.get(category.id) ?? 0, locale)
    return text ? [{ ...category, text }] : []
  })
  if (items.length === 0) return null

  return (
    <section className="hours" aria-label={t('hours.title')}>
      <span className="muted">
        {t('hours.since', { date: formatDayMonth(range.start, locale) })}
      </span>
      {items.map((item) => (
        <span key={item.id} className="hours__item">
          <span className="dot" style={{ background: item.color }} />
          <span className="hours__name">{item.name}</span>
          <span className="hours__value">{item.text}</span>
        </span>
      ))}
    </section>
  )
}
