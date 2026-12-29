import { useTranslation } from 'react-i18next'

/** One line for people who have not decided about categories yet, e.g. after an update. */
export function CategoriesHint() {
  const { t } = useTranslation()
  return (
    <div className="hint">
      <span className="hint__text">{t('widget.categoriesHint')}</span>
      <button className="hint__button" onClick={() => void window.api.openSettings()}>
        {t('widget.setUp')}
      </button>
      <button
        className="hint__button hint__button--quiet"
        onClick={() => void window.api.updateSettings({ categories: [] })}
        aria-label={t('categories.notNow')}
        title={t('categories.notNow')}
      >
        ×
      </button>
    </div>
  )
}
