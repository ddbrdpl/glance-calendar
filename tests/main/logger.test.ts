import { describe, expect, it } from 'vitest'
import { redact } from '../../src/main/logger'

describe('redact', () => {
  it('removes https, http and webcal links', () => {
    expect(
      redact(
        'GET https://calendar.google.com/calendar/ical/abc%40group/private-123/basic.ics failed',
      ),
    ).toBe('GET [url] failed')
    expect(redact('webcal://p01-caldav.icloud.com/published/2/XYZ and http://x.y/z')).toBe(
      '[url] and [url]',
    )
  })

  it('stops at quotes and brackets', () => {
    expect(redact('fetch("https://a.b/c") (https://d.e/f)')).toBe('fetch("[url]") ([url])')
  })

  it('leaves other text alone', () => {
    expect(redact('Calendar 42 refreshed in 120 ms')).toBe('Calendar 42 refreshed in 120 ms')
  })
})
