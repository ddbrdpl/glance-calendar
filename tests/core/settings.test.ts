import { describe, expect, it } from 'vitest'
import {
  CalendarUrlSchema,
  DEFAULT_SETTINGS,
  SettingsPatchSchema,
  SettingsSchema,
} from '../../src/shared/settings'

describe('SettingsSchema', () => {
  it('has sensible defaults', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({
      calendars: [],
      refreshMinutes: 30,
      language: 'system',
      theme: 'system',
      windowMode: 'desktop',
    })
  })

  it('keeps valid fields when one field is invalid', () => {
    const parsed = SettingsSchema.parse({ theme: 'dark', refreshMinutes: 1, language: 'klingon' })
    expect(parsed.theme).toBe('dark')
    expect(parsed.refreshMinutes).toBe(30)
    expect(parsed.language).toBe('system')
  })

  it('does not let the renderer patch calendars or unknown keys', () => {
    expect(SettingsPatchSchema.safeParse({ theme: 'light' }).success).toBe(true)
    expect(SettingsPatchSchema.safeParse({ calendars: [] }).success).toBe(false)
    expect(SettingsPatchSchema.safeParse({ isAdmin: true }).success).toBe(false)
  })
})

describe('SettingsPatchSchema', () => {
  it('contains only the fields that were sent, so a patch never resets other settings', () => {
    expect(SettingsPatchSchema.parse({ theme: 'light' })).toEqual({ theme: 'light' })
    expect(Object.keys(SettingsPatchSchema.parse({ theme: 'light' }))).toEqual(['theme'])
  })

  it('rejects invalid values instead of replacing them with defaults', () => {
    expect(SettingsPatchSchema.safeParse({ theme: 'pink' }).success).toBe(false)
    expect(SettingsPatchSchema.safeParse({ refreshMinutes: 1 }).success).toBe(false)
  })
})

describe('category settings', () => {
  const work = { id: 'w', name: 'Work', color: '#4f7cff', keywords: ['shift'], inTotals: true }

  it('accepts a valid patch and rejects bad categories', () => {
    const accepts = (categories: unknown) => SettingsPatchSchema.safeParse({ categories }).success
    expect(accepts([work])).toBe(true)
    expect(accepts([])).toBe(true)
    expect(accepts([{ ...work, color: 'red' }])).toBe(false)
    expect(accepts([{ ...work, name: '  ' }])).toBe(false)
    expect(accepts([work, work])).toBe(false)
  })

  it('keeps a calendar whose default category is damaged', () => {
    const calendar = { id: 'a', name: 'A', color: '#112233', enabled: true }
    const parsed = SettingsSchema.parse({ calendars: [{ ...calendar, defaultCategoryId: 5 }] })
    expect(parsed.calendars).toHaveLength(1)
    expect(parsed.calendars[0]?.defaultCategoryId).toBeUndefined()
  })
})

describe('CalendarUrlSchema', () => {
  it.each([
    'https://calendar.google.com/calendar/ical/x/basic.ics',
    'webcal://p01-caldav.icloud.com/published/2/abc',
    'http://localhost:8080/cal.ics',
  ])('accepts %s', (url) => {
    expect(CalendarUrlSchema.safeParse(url).success).toBe(true)
  })

  it.each(['javascript:alert(1)', 'file:///etc/passwd', 'ftp://x/y', 'not a url', ''])(
    'rejects %s',
    (url) => {
      expect(CalendarUrlSchema.safeParse(url).success).toBe(false)
    },
  )
})
