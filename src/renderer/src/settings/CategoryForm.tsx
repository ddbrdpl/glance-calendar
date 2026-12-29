import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Category } from '@shared/core/categories'
import { CATEGORY_LIMITS } from '@shared/settings'
import { ColorPicker } from './ColorPicker'
import { KeywordInput } from './KeywordInput'

interface Props {
  initial: Category
  isNew: boolean
  onSave: (category: Category) => Promise<void>
  onCancel: () => void
}

export function CategoryForm({ initial, isNew, onSave, onCancel }: Props) {
  const { t } = useTranslation()
  const [category, setCategory] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const nameId = useId()

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const name = category.name.trim()
    if (!name) return setError(t('form.needName'))
    try {
      await onSave({ ...category, name })
    } catch {
      setError(t('categories.saveFailed'))
    }
  }

  return (
    <form className="calendar-form" onSubmit={(e) => void submit(e)} noValidate>
      <label className="field" htmlFor={nameId}>
        <span className="field__label">{t('form.name')}</span>
        <input
          id={nameId}
          className="input"
          value={category.name}
          maxLength={CATEGORY_LIMITS.name}
          autoFocus
          onChange={(e) => setCategory({ ...category, name: e.target.value })}
        />
      </label>
      <ColorPicker
        value={category.color}
        onChange={(color) => setCategory({ ...category, color })}
      />
      <div className="field">
        <span className="field__label">{t('categories.keywords')}</span>
        <KeywordInput
          keywords={category.keywords}
          onChange={(keywords) => setCategory({ ...category, keywords })}
          example={t('categories.keywordsExample')}
        />
      </div>
      {error && <p className="field__error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="button button--ghost" onClick={onCancel}>
          {t('form.cancel')}
        </button>
        <button type="submit" className="button button--primary">
          {isNew ? t('categories.add') : t('form.save')}
        </button>
      </div>
    </form>
  )
}
