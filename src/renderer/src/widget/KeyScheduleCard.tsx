import type { KeySchedule } from '@shared/core/keyEvents'
import { formatTimeRange } from '@shared/format'

interface Props {
  schedule: KeySchedule
  locale: string
}

/** "Work today: 7:00–15:30" / "Day off". Hidden when no keywords are configured. */
export function KeyScheduleCard({ schedule, locale }: Props) {
  if (schedule.kind === 'disabled') return null

  let value: string
  switch (schedule.kind) {
    case 'off':
      value = 'Day off'
      break
    case 'allDay':
      value = 'All day'
      break
    case 'timed':
      value = schedule.blocks.map((block) => formatTimeRange(block, locale)).join(', ')
      break
  }

  return (
    <section
      className={`key-card ${schedule.kind === 'off' ? 'key-card--off' : ''}`}
      aria-label="Work today"
    >
      <span className="key-card__label">Work today</span>
      <span className="key-card__value">{value}</span>
    </section>
  )
}
