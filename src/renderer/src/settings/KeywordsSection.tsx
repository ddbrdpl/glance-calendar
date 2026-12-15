import { useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { addKeywords } from '@shared/core/keyEvents'

interface Props {
  keywords: string[]
  onChange: (keywords: string[]) => void
}

/** Tag-style editor for the "key events" keywords. */
export function KeywordsSection({ keywords, onChange }: Props) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState('')

  const commit = () => {
    if (!draft.trim()) return
    onChange(addKeywords(keywords, draft))
    setDraft('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commit()
    } else if (event.key === 'Backspace' && draft === '' && keywords.length > 0) {
      onChange(keywords.slice(0, -1))
    }
  }

  return (
    <section className="section">
      <h2>{t('keywords.title')}</h2>
      <p className="muted">{t('keywords.hint')}</p>
      <div className="tags">
        {keywords.map((keyword) => (
          <span key={keyword} className="tag">
            {keyword}
            <button
              className="tag__remove"
              onClick={() => onChange(keywords.filter((k) => k !== keyword))}
              aria-label={t('keywords.remove', { keyword })}
            >
              ×
            </button>
          </span>
        ))}
        <input
          className="tags__input"
          value={draft}
          placeholder={keywords.length === 0 ? t('keywords.example') : t('keywords.add')}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={commit}
          aria-label={t('keywords.addLabel')}
        />
      </div>
    </section>
  )
}
