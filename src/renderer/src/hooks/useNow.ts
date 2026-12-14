import { useEffect, useState } from 'react'

/**
 * The current time, updated at the start of every minute. Components read time
 * from here instead of calling Date.now() while rendering: rendering stays pure,
 * and the "current event" highlight and countdown change exactly on the minute.
 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const current = Date.now()
      setNow(current)
      // Re-align every time: timers drift, and the machine may have been asleep.
      timer = setTimeout(tick, 60_000 - (current % 60_000) + 50)
    }
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    return () => clearTimeout(timer)
  }, [])
  return now
}
