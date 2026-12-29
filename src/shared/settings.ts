import { z } from 'zod'
import type { Category } from './core/categories'

/**
 * User settings that are NOT secret. Calendar URLs live separately in the
 * encrypted secret store and never appear in this object.
 *
 * Every field of the file has `.catch(default)`: a settings file from an older version or
 * with one bad value keeps every other valid setting instead of resetting all.
 */

export const LANGUAGES = ['system', 'en', 'ru', 'cs'] as const
export const THEMES = ['system', 'light', 'dark'] as const
export const WINDOW_MODES = ['desktop', 'onTop', 'normal'] as const

export type WindowMode = (typeof WINDOW_MODES)[number]

export const REFRESH_MINUTES = { min: 5, max: 1440, default: 30 } as const

const HexColor = z.string().regex(/^#[0-9a-f]{6}$/i)

export const CalendarConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  color: HexColor,
  enabled: z.boolean(),
  /** For events that no category keyword matches. A bad value must not discard the calendar. */
  defaultCategoryId: z.string().min(1).optional().catch(undefined),
})
export type CalendarConfig = z.infer<typeof CalendarConfigSchema>

export const WindowBoundsSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})
export type WindowBounds = z.infer<typeof WindowBoundsSchema>

export const KEYWORD_LIMITS = { count: 20, length: 60 } as const
export const CATEGORY_LIMITS = { count: 20, name: 40 } as const

const Keywords = z.array(z.string().max(KEYWORD_LIMITS.length)).max(KEYWORD_LIMITS.count)

export const CategorySchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(CATEGORY_LIMITS.name),
  color: HexColor,
  keywords: Keywords,
  inTotals: z.boolean(),
}) satisfies z.ZodType<Category>

/** Strict rules for the settings the renderer may change. */
const editable = {
  keywords: Keywords,
  /** In priority order. `null`: the starter categories have not been offered yet. */
  categories: z
    .array(CategorySchema)
    .max(CATEGORY_LIMITS.count)
    .refine((list) => new Set(list.map((c) => c.id)).size === list.length, 'duplicate-id')
    .nullable(),
  /** The category that also counts the "Work today" events, see `buildCategoryRules`. */
  scheduleCategoryId: z.string().min(1).nullable(),
  showHours: z.boolean(),
  refreshMinutes: z.number().int().min(REFRESH_MINUTES.min).max(REFRESH_MINUTES.max),
  language: z.enum(LANGUAGES),
  theme: z.enum(THEMES),
  windowMode: z.enum(WINDOW_MODES),
}

/** The settings file: forgiving, every invalid or missing field falls back to its default. */
export const SettingsSchema = z.object({
  calendars: z.array(CalendarConfigSchema).catch([]),
  keywords: editable.keywords.catch([]),
  categories: editable.categories.catch(null),
  scheduleCategoryId: editable.scheduleCategoryId.catch(null),
  showHours: editable.showHours.catch(true),
  refreshMinutes: editable.refreshMinutes.catch(REFRESH_MINUTES.default),
  language: editable.language.catch('system'),
  theme: editable.theme.catch('system'),
  windowMode: editable.windowMode.catch('desktop'),
  windowBounds: WindowBoundsSchema.optional().catch(undefined),
})
export type Settings = z.infer<typeof SettingsSchema>

export const DEFAULT_SETTINGS: Settings = SettingsSchema.parse({})

/**
 * A change sent by the renderer through `settings:update`: strict, so a bad value is
 * rejected. Built from the rules without `.catch`, which would silently turn a bad
 * value into the default. Calendars have their own channels.
 */
export const SettingsPatchSchema = z.object(editable).partial().strict()
export type SettingsPatch = z.infer<typeof SettingsPatchSchema>

/** iCal links are usually https; Apple and Outlook also hand out `webcal://`. */
export const CalendarUrlSchema = z
  .string()
  .trim()
  .max(4096)
  .refine((value) => {
    try {
      return ['https:', 'http:', 'webcal:'].includes(new URL(value).protocol)
    } catch {
      return false
    }
  }, 'invalid-url')

export const CalendarInputSchema = z.object({
  /** Omitted when adding a new calendar. */
  id: z.string().min(1).optional(),
  name: CalendarConfigSchema.shape.name,
  color: HexColor,
  enabled: z.boolean().default(true),
  /** `null` clears the default category; omit to keep it. */
  defaultCategoryId: z.string().min(1).nullable().optional(),
  /** Required for a new calendar; omit to keep the stored link. */
  url: CalendarUrlSchema.optional(),
})
export type CalendarInput = z.input<typeof CalendarInputSchema>
