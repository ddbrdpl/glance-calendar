import { buildDay } from '@shared/core/agenda'
import { daysBetween } from '@shared/core/dayNavigation'
import { selectKeySchedule } from '@shared/core/keyEvents'
import type { CalendarEvent, LocalDate } from '@shared/core/types'
import { formatRelativeDay } from '@shared/format'
import { useTranslation } from 'react-i18next'
import { DaySection } from './DaySection'
import { KeyScheduleCard } from './KeyScheduleCard'

interface Props {
  day: LocalDate
  today: LocalDate
  /** `null` while loading. */
  events: CalendarEvent[] | null
  keywords: readonly string[]
  colors: ReadonlyMap<string, string>
  now: number
  locale: string
}

/** Any day except today: its work schedule and its events. */
export function OtherDay({ day, today, events, keywords, colors, now, locale }: Props) {
  const { t } = useTranslation()
  // The answer takes about a millisecond: an empty frame is calmer than a flashing "loading".
  if (!events) return <div className="scroll" />

  return (
    <>
      <KeyScheduleCard
        label={t('widget.work')}
        schedule={selectKeySchedule(events, keywords, day)}
        locale={locale}
      />
      {/* The key gives every day its own scroll position. */}
      <div className="scroll" key={day}>
        <DaySection
          title={formatRelativeDay(daysBetween(today, day), locale)}
          day={day}
          items={buildDay(events, day, now)}
          colors={colors}
          now={now}
          locale={locale}
          emptyText={t('widget.nothingThatDay')}
          dimPast={false}
        />
      </div>
    </>
  )
}
