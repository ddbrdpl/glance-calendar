import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { CALENDAR_COLORS } from '@shared/palette'

interface Props {
  value: string
  onChange: (color: string) => void
}

export function ColorPicker({ value, onChange }: Props) {
  const { t } = useTranslation()
  const name = useId()
  return (
    <fieldset className="field">
      <legend className="field__label">{t('form.color')}</legend>
      <div className="swatches">
        {CALENDAR_COLORS.map((c) => (
          <label key={c} className="swatch" style={{ background: c }} title={c}>
            <input
              type="radio"
              name={name}
              value={c}
              checked={value === c}
              onChange={() => onChange(c)}
              aria-label={c}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
