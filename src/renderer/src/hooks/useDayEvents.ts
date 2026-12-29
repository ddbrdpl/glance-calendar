import { useEffect, useState } from 'react'
import type { SelectedDay } from '@shared/core/dayNavigation'
import type { CalendarEvent } from '@shared/core/types'

interface Loaded {
  day: SelectedDay
  events: CalendarEvent[]
}

/**
 * Events of a browsed day, requested from main; `null` while loading. Today needs no request:
 * its events are part of the pushed state.
 *
 * `revision` is any value that changes with the calendar data, so the open day is read again
 * after a refresh. The previous list stays visible until then.
 */
export function useDayEvents(day: SelectedDay, revision: unknown): CalendarEvent[] | null {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  useEffect(() => {
    if (day === null) return
    // Answers can arrive after the user has moved on; only the latest request may set state.
    let active = true
    window.api
      .getDay(day)
      .catch(() => [])
      .then((events) => {
        if (active) setLoaded({ day, events })
      })
    return () => {
      active = false
    }
  }, [day, revision])
  return loaded?.day === day ? loaded.events : null
}
