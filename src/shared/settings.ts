import { z } from 'zod'

/**
 * User settings that are NOT secret. Calendar URLs live separately in the
 * encrypted secret store and never appear in this object.
 *
 * Every field has `.catch(default)`: a settings file from an older version or
 * with one bad value keeps every other valid setting instead of resetting all.
 */

export const LANGUAGES = ['system', 'en', 'ru', 'cs'] as const
export const THEMES = ['system', 'light', 'dark'] as const
export const WINDOW_MODES = ['desktop', 'onTop', 'normal'] as const

export const REFRESH_MINUTES = { min: 5, max: 1440, default: 30 } as const

const HexColor = z.string().regex(/^#[0-9a-f]{6}$/i)

export const CalendarConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  color: HexColor,
  enabled: z.boolean(),
})
export type CalendarConfig = z.infer<typeof CalendarConfigSchema>

export const WindowBoundsSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})
export type WindowBounds = z.infer<typeof WindowBoundsSchema>

export const SettingsSchema = z.object({
  calendars: z.array(CalendarConfigSchema).catch([]),
  keywords: z.array(z.string().max(60)).max(20).catch([]),
  refreshMinutes: z
    .number()
    .int()
    .min(REFRESH_MINUTES.min)
    .max(REFRESH_MINUTES.max)
    .catch(REFRESH_MINUTES.default),
  language: z.enum(LANGUAGES).catch('system'),
  theme: z.enum(THEMES).catch('system'),
  windowMode: z.enum(WINDOW_MODES).catch('desktop'),
  launchAtLogin: z.boolean().catch(false),
  windowBounds: WindowBoundsSchema.optional().catch(undefined),
})
export type Settings = z.infer<typeof SettingsSchema>

export const DEFAULT_SETTINGS: Settings = SettingsSchema.parse({})

/** Fields the renderer may change through `settings:update`. Calendars have their own channels. */
export const SettingsPatchSchema = SettingsSchema.omit({ calendars: true, windowBounds: true })
  .partial()
  .strict()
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
  /** Required for a new calendar; omit to keep the stored link. */
  url: CalendarUrlSchema.optional(),
})
export type CalendarInput = z.input<typeof CalendarInputSchema>
