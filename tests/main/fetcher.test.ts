import { describe, expect, it } from 'vitest'
import {
  FetchError,
  fetchIcs,
  maskCalendarUrl,
  normalizeCalendarUrl,
  type FetchFn,
} from '../../src/main/calendar/fetcher'

const SECRET_URL = 'https://calendar.example.com/private-token-123/basic.ics'
const ICS = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n'

const respond =
  (body: string, init?: ResponseInit): FetchFn =>
  async () =>
    new Response(body, init)

async function failure(promise: Promise<unknown>): Promise<FetchError> {
  const error = await promise.then(
    () => {
      throw new Error('expected a failure')
    },
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(FetchError)
  // The whole point of FetchError: its message never contains the link.
  expect((error as FetchError).message).not.toContain('private-token')
  return error as FetchError
}

describe('calendar URLs', () => {
  it('turns webcal into https', () => {
    expect(normalizeCalendarUrl('webcal://p01.icloud.com/x')).toBe('https://p01.icloud.com/x')
    expect(normalizeCalendarUrl(' https://a.b/c ')).toBe('https://a.b/c')
  })

  it('masks everything but the host', () => {
    expect(maskCalendarUrl(SECRET_URL)).toBe('calendar.example.com/…')
    expect(maskCalendarUrl('not a url')).toBe('…')
  })
})

describe('fetchIcs', () => {
  it('returns the body of a valid feed', async () => {
    expect(await fetchIcs(SECRET_URL, { fetchFn: respond(ICS) })).toBe(ICS)
  })

  it('accepts a feed that starts with a byte-order mark', async () => {
    const withBom = '\uFEFF' + ICS
    expect(await fetchIcs(SECRET_URL, { fetchFn: respond(withBom) })).toContain('BEGIN:VCALENDAR')
  })

  it('requests the https form of a webcal link', async () => {
    let requested = ''
    const fetchFn: FetchFn = async (url) => {
      requested = url
      return new Response(ICS)
    }
    await fetchIcs('webcal://example.com/cal.ics', { fetchFn })
    expect(requested).toBe('https://example.com/cal.ics')
  })

  it('reports HTTP errors with the status', async () => {
    const error = await failure(fetchIcs(SECRET_URL, { fetchFn: respond('nope', { status: 404 }) }))
    expect(error).toMatchObject({ kind: 'http', status: 404 })
  })

  it('rejects responses that are not iCalendar (e.g. a login page)', async () => {
    const error = await failure(fetchIcs(SECRET_URL, { fetchFn: respond('<html>Sign in</html>') }))
    expect(error.kind).toBe('not-ics')
  })

  it('rejects oversized feeds', async () => {
    const error = await failure(fetchIcs(SECRET_URL, { fetchFn: respond(ICS), maxBytes: 10 }))
    expect(error.kind).toBe('too-large')
  })

  it('maps network errors without leaking their message', async () => {
    const fetchFn: FetchFn = async () => {
      throw new TypeError(`fetch failed for ${SECRET_URL}`)
    }
    expect((await failure(fetchIcs(SECRET_URL, { fetchFn }))).kind).toBe('network')
  })

  it('times out', async () => {
    const fetchFn: FetchFn = (_url, { signal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason)),
      )
    const error = await failure(fetchIcs(SECRET_URL, { fetchFn, timeoutMs: 10 }))
    expect(error.kind).toBe('timeout')
  })
})
