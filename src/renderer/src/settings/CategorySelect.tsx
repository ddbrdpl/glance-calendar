import type { Category } from '@shared/core/categories'

interface Props {
  label: string
  categories: readonly Category[]
  value: string | null
  noneLabel: string
  onChange: (id: string | null) => void
}

/** A settings row that picks one category or none. */
export function CategorySelect({ label, categories, value, noneLabel, onChange }: Props) {
  return (
    <label className="row">
      <span className="row__label">{label}</span>
      <select
        className="input"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">{noneLabel}</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  )
}
