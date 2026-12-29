import type { CalendarConfig, CalendarInput, Settings, SettingsPatch } from './settings'

/**
 * How requests from the renderer change the settings. Pure, so the rules that keep the
 * settings consistent are tested without Electron.
 */

/** Removes references to categories that no longer exist. */
function dropDanglingCategories(settings: Settings): Settings {
  const known = new Set(settings.categories?.map((c) => c.id))
  const { scheduleCategoryId } = settings
  return {
    ...settings,
    scheduleCategoryId:
      scheduleCategoryId !== null && known.has(scheduleCategoryId) ? scheduleCategoryId : null,
    calendars: settings.calendars.map(({ defaultCategoryId, ...calendar }) =>
      defaultCategoryId !== undefined && known.has(defaultCategoryId)
        ? { ...calendar, defaultCategoryId }
        : calendar,
    ),
  }
}

export function applySettingsPatch(settings: Settings, patch: SettingsPatch): Settings {
  // zod's partial() types absent keys as `undefined`; drop them so they don't overwrite values.
  const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined))
  return dropDanglingCategories({ ...settings, ...defined })
}

/** Adds the calendar, or replaces the one with this id in place. */
export function applyCalendarInput(
  settings: Settings,
  id: string,
  input: Omit<CalendarInput, 'enabled'> & { enabled: boolean },
): Settings {
  const existing = settings.calendars.find((c) => c.id === id)
  // `undefined` keeps the stored category, so a form that does not show it cannot reset it.
  const categoryId =
    input.defaultCategoryId === undefined ? existing?.defaultCategoryId : input.defaultCategoryId
  const entry: CalendarConfig = {
    id,
    name: input.name,
    color: input.color,
    enabled: input.enabled,
    ...(categoryId ? { defaultCategoryId: categoryId } : {}),
  }
  return dropDanglingCategories({
    ...settings,
    calendars: existing
      ? settings.calendars.map((c) => (c.id === id ? entry : c))
      : [...settings.calendars, entry],
  })
}
