import { useEffect, useState } from 'react'
import type { AppInfo } from '@shared/ipc-contract'

export function App() {
  const [info, setInfo] = useState<AppInfo | null>(null)

  useEffect(() => {
    void window.api.getAppInfo().then(setInfo)
  }, [])

  return (
    <main className="app">
      <h1>Glance Calendar</h1>
      {info && (
        <p className="muted">
          v{info.version} · {info.platform}
          {info.isDemo && ' · demo'}
        </p>
      )}
    </main>
  )
}
