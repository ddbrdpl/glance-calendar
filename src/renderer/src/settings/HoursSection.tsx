import { useTranslation } from 'react-i18next'
import type { Settings, SettingsPatch } from '@shared/settings'

interface Props {
  settings: Settings
  onChange: (patch: SettingsPatch) => Promise<void>
}

/** Whether the widget shows the monthly hours, and for which categories. */
export function HoursSection({ settings, onChange }: Props) {
  const { t } = useTranslation()
  const { categories, showHours } = settings
  if (!categories || categories.length === 0) return null

  const setInTotals = (id: string, inTotals: boolean) =>
    onChange({ categories: categories.map((c) => (c.id === id ? { ...c, inTotals } : c)) })

  return (
    <section className="section">
      <h2>{t('hours.title')}</h2>
      <div className="row">
        <span>{t('hours.show')}</span>
        <label className="switch">
          <input
            type="checkbox"
            checked={showHours}
            onChange={(e) => void onChange({ showHours: e.target.checked })}
            aria-label={t('hours.show')}
          />
          <span />
        </label>
      </div>
      {showHours && (
        <fieldset className="field">
          <legend className="field__label">{t('hours.categories')}</legend>
          {categories.map((category) => (
            <label key={category.id} className="check">
              <input
                type="checkbox"
                checked={category.inTotals}
                onChange={(e) => void setInTotals(category.id, e.target.checked)}
              />
              {category.name}
            </label>
          ))}
        </fieldset>
      )}
    </section>
  )
}
