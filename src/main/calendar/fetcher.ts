import type { FetchErrorKind } from '@shared/calendarState'

/**
 * A download failure. The message is built only from `kind` and the HTTP
 * status, never from the URL or the underlying error, so it is safe to log
 * and to show in the UI.
 */
export class FetchError extends Error {
  constructor(
    readonly kind: FetchErrorKind,
    readonly status?: number,
  ) {
    super(`Calendar download failed: ${kind}${status ? ` (HTTP ${status})` : ''}`)
    this.name = 'FetchError'
  }
}

export type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Response>

export interface FetchOptions {
  fetchFn: FetchFn
  timeoutMs?: number
  maxBytes?: number
}

/** `webcal://` is just "https, but open it in a calendar app". */
export function normalizeCalendarUrl(url: string): string {
  return url.trim().replace(/^webcal:\/\//i, 'https://')
}

/** A display-safe form of a link: only the host, e.g. `calendar.google.com/…`. */
export function maskCalendarUrl(url: string): string {
  try {
    return `${new URL(normalizeCalendarUrl(url)).host}/…`
  } catch {
    return '…'
  }
}

/** Downloads an .ics feed and checks that it really is iCalendar data. */
export async function fetchIcs(url: string, options: FetchOptions): Promise<string> {
  const { fetchFn, timeoutMs = 30_000, maxBytes = 20 * 1024 * 1024 } = options

  let response: Response
  try {
    response = await fetchFn(normalizeCalendarUrl(url), { signal: AbortSignal.timeout(timeoutMs) })
  } catch (error) {
    const name = (error as { name?: unknown } | null)?.name
    throw new FetchError(name === 'TimeoutError' || name === 'AbortError' ? 'timeout' : 'network')
  }

  if (!response.ok) throw new FetchError('http', response.status)

  const declared = Number(response.headers.get('content-length'))
  if (declared > maxBytes) throw new FetchError('too-large')

  const text = await response.text()
  if (text.length > maxBytes) throw new FetchError('too-large')
  // Strip a BOM; an HTML login page or error page is the usual wrong answer here.
  if (
    !text
      .replace(/^\uFEFF/, '')
      .trimStart()
      .startsWith('BEGIN:VCALENDAR')
  ) {
    throw new FetchError('not-ics')
  }
  return text
}
