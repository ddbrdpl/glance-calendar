import { localMidnight } from '@shared/core/time'
import type { LocalDate } from '@shared/core/types'
import { formatHeaderDate } from '@shared/format'
import { useTranslation } from 'react-i18next'
import { ChevronIcon, RefreshIcon, SettingsIcon } from './icons'

interface Props {
  day: LocalDate
  isToday: boolean
  locale: string
  refreshing: boolean
  /** Without calendars there is nothing to browse. */
  canBrowse: boolean
  onStep: (days: number) => void
  onToday: () => void
  onRefresh: () => void
  onSettings: () => void
}

export function Header({
  day,
  isToday,
  locale,
  refreshing,
  canBrowse,
  onStep,
  onToday,
  onRefresh,
  onSettings,
}: Props) {
  const { t } = useTranslation()
  const { weekday, date } = formatHeaderDate(localMidnight(day), locale)
  return (
    <header>
      <div className="header__top">
        <div className="header__weekday">{weekday}</div>
        <div className="header__actions">
          {canBrowse && (
            <>
              <button
                className="icon-button"
                onClick={() => onStep(-1)}
                aria-label={t('widget.previousDay')}
                title={t('widget.previousDay')}
              >
                <ChevronIcon direction="left" />
              </button>
              <button
                className="icon-button"
                onClick={() => onStep(1)}
                aria-label={t('widget.nextDay')}
                title={t('widget.nextDay')}
              >
                <ChevronIcon direction="right" />
              </button>
            </>
          )}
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
      </div>
      <div className="header__date">
        {date}
        {!isToday && (
          <button className="today-button" onClick={onToday}>
            {t('widget.today')}
          </button>
        )}
      </div>
    </header>
  )
}
