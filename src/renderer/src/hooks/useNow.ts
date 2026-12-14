import { useEffect, useState } from 'react'

/**
 * The current time, refreshed every `intervalMs`. Components read time from
 * here instead of calling Date.now() while rendering, which keeps rendering
 * pure and makes "current event" and the countdown update on their own.
 */
export function useNow(intervalMs = 15_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
