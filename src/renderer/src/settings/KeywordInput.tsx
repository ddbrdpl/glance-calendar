import { useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { addKeywords } from '@shared/core/keyEvents'
import { KEYWORD_LIMITS } from '@shared/settings'

interface Props {
  keywords: string[]
  onChange: (keywords: string[]) => void
  /** Shown while the list is empty. */
  example: string
}

/** Tag-style editor for a list of keywords. Enter, a comma or leaving the field adds the word. */
export function KeywordInput({ keywords, onChange, example }: Props) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState('')

  const commit = () => {
    if (!draft.trim()) return
    onChange(addKeywords(keywords, draft).slice(0, KEYWORD_LIMITS.count))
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
    <div className="tags">
      {keywords.map((keyword) => (
        <span key={keyword} className="tag">
          {keyword}
          <button
            type="button"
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
        maxLength={KEYWORD_LIMITS.length}
        placeholder={keywords.length === 0 ? example : t('keywords.add')}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        aria-label={t('keywords.addLabel')}
      />
    </div>
  )
}
