import { useState, type KeyboardEvent } from 'react'
import { addKeywords } from '@shared/core/keyEvents'

interface Props {
  keywords: string[]
  onChange: (keywords: string[]) => void
}

/** Tag-style editor for the "key events" keywords. */
export function KeywordsSection({ keywords, onChange }: Props) {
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
      <h2>Work schedule</h2>
      <p className="muted">
        Events whose title contains one of these words are shown as “Work today: 7:00–17:00”. On
        days without them the widget says “Day off”. Leave empty to hide the block.
      </p>
      <div className="tags">
        {keywords.map((keyword) => (
          <span key={keyword} className="tag">
            {keyword}
            <button
              className="tag__remove"
              onClick={() => onChange(keywords.filter((k) => k !== keyword))}
              aria-label={`Remove ${keyword}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          className="tags__input"
          value={draft}
          placeholder={keywords.length === 0 ? 'e.g. shift' : 'Add…'}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={commit}
          aria-label="Add keyword"
        />
      </div>
    </section>
  )
}
