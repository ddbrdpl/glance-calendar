import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Category } from '@shared/core/categories'
import { pickNextColor } from '@shared/palette'
import { CATEGORY_LIMITS, type Settings, type SettingsPatch } from '@shared/settings'
import { createStarterCategories, STARTER_CATEGORIES } from '@shared/starterCategories'
import { CategoryForm } from './CategoryForm'
import { CategorySelect } from './CategorySelect'

interface Props {
  settings: Settings
  onChange: (patch: SettingsPatch) => Promise<void>
}

const newId = () => crypto.randomUUID()

/** Categories in priority order, and the default category of each calendar. */
export function CategoriesSection({ settings, onChange }: Props) {
  const { t } = useTranslation()
  /** The category in the open form; one that is not in the list yet is being added. */
  const [editing, setEditing] = useState<Category | null>(null)
  const { categories, calendars } = settings

  if (categories === null) {
    return <StarterCategories settings={settings} onChange={onChange} />
  }

  const usedColors = [...calendars, ...categories].map((c) => c.color)
  const isNew = editing !== null && !categories.some((c) => c.id === editing.id)

  const save = async (category: Category) => {
    await onChange({
      categories: isNew
        ? [...categories, category]
        : categories.map((c) => (c.id === category.id ? category : c)),
    })
    setEditing(null)
  }

  const remove = (category: Category) => {
    if (!confirm(t('categories.confirmRemove', { name: category.name }))) return
    void onChange({ categories: categories.filter((c) => c.id !== category.id) })
  }

  const moveUp = (index: number) => {
    const next = [...categories]
    const [moved] = next.splice(index, 1)
    if (moved) next.splice(index - 1, 0, moved)
    void onChange({ categories: next })
  }

  const rulesText = (category: Category) => {
    const words = [
      ...category.keywords,
      ...(category.id === settings.scheduleCategoryId ? settings.keywords : []),
    ]
    return words.length > 0 ? words.join(', ') : t('categories.noKeywords')
  }

  const form = editing && (
    <CategoryForm
      key={editing.id}
      initial={editing}
      isNew={isNew}
      onSave={save}
      onCancel={() => setEditing(null)}
    />
  )

  return (
    <section className="section">
      <h2>{t('categories.title')}</h2>
      <p className="muted">{t('categories.hint')}</p>

      {categories.length > 0 && (
        <ol className="calendar-list">
          {categories.map((category, index) =>
            editing?.id === category.id ? (
              <li key={category.id}>{form}</li>
            ) : (
              <li key={category.id} className="calendar-row">
                <span className="calendar-row__swatch" style={{ background: category.color }} />
                <span className="calendar-row__text">
                  <span className="calendar-row__name">{category.name}</span>
                  <span className="calendar-row__url muted">{rulesText(category)}</span>
                </span>
                <button
                  className="button button--ghost"
                  disabled={index === 0}
                  onClick={() => moveUp(index)}
                  aria-label={t('categories.moveUp', { name: category.name })}
                  title={t('categories.moveUp', { name: category.name })}
                >
                  ↑
                </button>
                <button className="button button--ghost" onClick={() => setEditing(category)}>
                  {t('settings.edit')}
                </button>
                <button
                  className="button button--ghost button--danger"
                  onClick={() => remove(category)}
                >
                  {t('settings.remove')}
                </button>
              </li>
            ),
          )}
        </ol>
      )}

      {isNew
        ? form
        : categories.length < CATEGORY_LIMITS.count && (
            <button
              className="button"
              onClick={() =>
                setEditing({
                  id: newId(),
                  name: '',
                  color: pickNextColor(usedColors),
                  keywords: [],
                  inTotals: true,
                })
              }
            >
              + {t('categories.add')}
            </button>
          )}

      {categories.length > 0 && calendars.length > 0 && (
        <>
          <h3>{t('categories.calendarDefaults')}</h3>
          <p className="muted">{t('categories.calendarDefaultsHint')}</p>
          {calendars.map((calendar) => (
            <CategorySelect
              key={calendar.id}
              label={calendar.name}
              categories={categories}
              value={calendar.defaultCategoryId ?? null}
              noneLabel={t('categories.none')}
              onChange={(id) =>
                void window.api.saveCalendar({ ...calendar, defaultCategoryId: id })
              }
            />
          ))}
        </>
      )}
    </section>
  )
}

/** Offered once; both answers store a list, so the offer does not come back. */
function StarterCategories({ settings, onChange }: Props) {
  const { t } = useTranslation()
  const names = {
    work: t('categories.starter.work'),
    study: t('categories.starter.study'),
    leisure: t('categories.starter.leisure'),
  }

  const accept = () => {
    const starters = createStarterCategories(
      names,
      settings.calendars.map((c) => c.color),
      newId,
    )
    void onChange({
      categories: STARTER_CATEGORIES.map((key) => starters[key]),
      // "Work" counts the same events as "Work today" from the start.
      scheduleCategoryId: starters.work.id,
    })
  }

  return (
    <section className="section">
      <h2>{t('categories.title')}</h2>
      <p className="muted">{t('categories.offer')}</p>
      <div className="starter">
        {STARTER_CATEGORIES.map((key) => (
          <span key={key} className="starter__name">
            {names[key]}
          </span>
        ))}
      </div>
      <div className="form-actions">
        <button className="button button--ghost" onClick={() => void onChange({ categories: [] })}>
          {t('categories.notNow')}
        </button>
        <button className="button button--primary" onClick={accept}>
          {t('categories.addStarter')}
        </button>
      </div>
    </section>
  )
}
