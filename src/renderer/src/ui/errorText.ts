import type { FetchErrorKind } from '@shared/calendarState'

/** Human-readable reasons for a failed download (shared by the widget and settings). */
export const ERROR_TEXT: Record<FetchErrorKind, string> = {
  network: 'no connection',
  timeout: 'timed out',
  http: 'the server refused the request',
  'not-ics': 'this is not an iCal (.ics) link',
  'too-large': 'the file is too large',
  'no-url': 'the link is missing',
}
