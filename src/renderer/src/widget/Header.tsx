import { formatHeaderDate } from '@shared/format'
import { RefreshIcon, SettingsIcon } from './icons'

interface Props {
  now: number
  locale: string
  refreshing: boolean
  onRefresh: () => void
  onSettings: () => void
}

export function Header({ now, locale, refreshing, onRefresh, onSettings }: Props) {
  const { weekday, date } = formatHeaderDate(now, locale)
  return (
    <header className="header">
      <div>
        <div className="header__weekday">{weekday}</div>
        <div className="header__date">{date}</div>
      </div>
      <div className="header__actions">
        <button
          className="icon-button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh"
          title="Refresh"
        >
          <RefreshIcon spinning={refreshing} />
        </button>
        <button className="icon-button" onClick={onSettings} aria-label="Settings" title="Settings">
          <SettingsIcon />
        </button>
      </div>
    </header>
  )
}
