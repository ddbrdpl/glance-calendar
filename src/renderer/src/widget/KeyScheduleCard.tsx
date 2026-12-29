import type { KeySchedule } from '@shared/core/keyEvents'
import { formatTimeRange } from '@shared/format'
import { useTranslation } from 'react-i18next'

interface Props {
  /** "Work today", or just "Work" on another day. */
  label: string
  schedule: KeySchedule
  locale: string
}

/** "Work today: 7:00–15:30" / "Day off". Hidden when no keywords are configured. */
export function KeyScheduleCard({ label, schedule, locale }: Props) {
  const { t } = useTranslation()
  if (schedule.kind === 'disabled') return null

  let value: string
  switch (schedule.kind) {
    case 'off':
      value = t('widget.dayOff')
      break
    case 'allDay':
      value = t('common.allDay')
      break
    case 'timed':
      value = schedule.blocks.map((block) => formatTimeRange(block, locale)).join(', ')
      break
  }

  return (
    <section
      className={`key-card ${schedule.kind === 'off' ? 'key-card--off' : ''}`}
      aria-label={label}
    >
      <span className="key-card__label">{label}</span>
      <span className="key-card__value">{value}</span>
    </section>
  )
}
