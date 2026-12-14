import { useEffect, useState } from 'react'
import type { CalendarState } from '@shared/calendarState'
import type { Settings } from '@shared/settings'

/**
 * Requests the initial value and subscribes to pushes from main.
 * If a push arrives before the initial response, the response is stale and is
 * ignored, so an older snapshot never overwrites a newer one.
 */
function useLiveValue<T>(
  request: () => Promise<T>,
  subscribe: (listener: (value: T) => void) => () => void,
): T | null {
  const [value, setValue] = useState<T | null>(null)
  useEffect(() => {
    let active = true
    let pushed = false
    const unsubscribe = subscribe((next) => {
      pushed = true
      setValue(next)
    })
    void request().then((initial) => {
      if (active && !pushed) setValue(initial)
    })
    return () => {
      active = false
      unsubscribe()
    }
    // request/subscribe are stable module-level functions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return value
}

export function useCalendarState(): CalendarState | null {
  return useLiveValue(window.api.getCalendarState, window.api.onCalendarState)
}

export function useSettings(): Settings | null {
  return useLiveValue(
    () => window.api.getSettings().then((view) => view.settings),
    window.api.onSettings,
  )
}

/** The UI locale. Until i18n lands this follows the system language. */
export function useLocale(): string {
  return navigator.language
}
