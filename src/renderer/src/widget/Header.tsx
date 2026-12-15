import { formatHeaderDate } from '@shared/format'
import { useTranslation } from 'react-i18next'
import { RefreshIcon, SettingsIcon } from './icons'

interface Props {
  now: number
  locale: string
  refreshing: boolean
  onRefresh: () => void
  onSettings: () => void
}

export function Header({ now, locale, refreshing, onRefresh, onSettings }: Props) {
  const { t } = useTranslation()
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
          aria-label={t('common.refresh')}
          title={t('common.refresh')}
        >
          <RefreshIcon spinning={refreshing} />
        </button>
        <button
          className="icon-button"
          onClick={onSettings}
          aria-label={t('common.settings')}
          title={t('common.settings')}
        >
          <SettingsIcon />
        </button>
      </div>
    </header>
  )
}
