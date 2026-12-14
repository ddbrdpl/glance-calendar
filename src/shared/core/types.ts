/** A calendar day in the user's local time zone, formatted `YYYY-MM-DD`. */
export type LocalDate = string

/**
 * When an event happens.
 *
 * Timed events are stored as absolute instants (epoch ms), so they display
 * correctly in any time zone. All-day events are stored as plain dates: "March 10"
 * is March 10 wherever you are, and converting it to an instant would shift it
 * to the wrong day when the time zone changes.
 */
export type EventTiming =
  | { kind: 'timed'; start: number; end: number }
  /** `endDate` is exclusive, as in iCalendar: a one-day event on 2026-03-10 ends 2026-03-11. */
  | { kind: 'allDay'; startDate: LocalDate; endDate: LocalDate }

export interface CalendarEvent {
  /** Unique per occurrence: calendar + UID + occurrence start. */
  id: string
  calendarId: string
  title: string
  location?: string
  timing: EventTiming
}

/** A half-open interval [start, end) in epoch ms. */
export interface Interval {
  start: number
  end: number
}
