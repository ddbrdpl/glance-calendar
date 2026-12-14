import { formatHeaderDate } from '@shared/format'
import { RefreshIcon } from './icons'

interface Props {
  now: number
  locale: string
  refreshing: boolean
  onRefresh: () => void
}

export function Header({ now, locale, refreshing, onRefresh }: Props) {
  const { weekday, date } = formatHeaderDate(now, locale)
  return (
    <header className="header">
      <div>
        <div className="header__weekday">{weekday}</div>
        <div className="header__date">{date}</div>
      </div>
      <button
        className="icon-button no-drag"
        onClick={onRefresh}
        disabled={refreshing}
        aria-label="Refresh"
        title="Refresh"
      >
        <RefreshIcon spinning={refreshing} />
      </button>
    </header>
  )
}
