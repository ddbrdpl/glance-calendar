import { useTranslation } from 'react-i18next'
import type { Settings, SettingsPatch } from '@shared/settings'
import { CategorySelect } from './CategorySelect'
import { KeywordInput } from './KeywordInput'

interface Props {
  settings: Settings
  onChange: (patch: SettingsPatch) => Promise<void>
}

/** The "Work today" keywords and the category that counts the same events. */
export function KeywordsSection({ settings, onChange }: Props) {
  const { t } = useTranslation()
  const { categories } = settings
  return (
    <section className="section">
      <h2>{t('keywords.title')}</h2>
      <p className="muted">{t('keywords.hint')}</p>
      <KeywordInput
        keywords={settings.keywords}
        onChange={(keywords) => void onChange({ keywords })}
        example={t('keywords.example')}
      />
      {categories && categories.length > 0 && (
        <CategorySelect
          label={t('keywords.category')}
          categories={categories}
          value={settings.scheduleCategoryId}
          noneLabel={t('categories.notLinked')}
          onChange={(id) => void onChange({ scheduleCategoryId: id })}
        />
      )}
    </section>
  )
}
