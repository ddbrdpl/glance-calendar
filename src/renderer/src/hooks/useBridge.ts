import { useEffect, useState } from 'react'
import type { CalendarState } from '@shared/calendarState'
import type { AppInfo, SettingsView } from '@shared/ipc-contract'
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

/**
 * Settings plus masked links and the encryption status, for the settings screen.
 * Any settings push triggers a re-fetch, because masked links are not part of the push.
 */
export function useSettingsView(): [SettingsView | null, (view: SettingsView) => void] {
  const [view, setView] = useState<SettingsView | null>(null)
  useEffect(() => {
    let active = true
    const load = () =>
      void window.api.getSettings().then((next) => {
        if (active) setView(next)
      })
    load()
    const unsubscribe = window.api.onSettings(load)
    return () => {
      active = false
      unsubscribe()
    }
  }, [])
  return [view, setView]
}

export function useAppInfo(): AppInfo | null {
  const [info, setInfo] = useState<AppInfo | null>(null)
  useEffect(() => {
    void window.api.getAppInfo().then(setInfo)
  }, [])
  return info
}

/** The UI locale. Until i18n lands this follows the system language. */
export function useLocale(): string {
  return navigator.language
}
