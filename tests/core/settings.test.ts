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
      launchAtLogin: false,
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
