import { useSettings } from '../hooks/useBridge'
import { SettingsView } from '../settings/SettingsView'
import { Widget } from '../widget/Widget'
import { LocalizationProvider } from './LocalizationProvider'

/** One renderer bundle, two windows: the URL hash picks the screen (see main/windows/common.ts). */
export function App() {
  const settings = useSettings()
  // Wait for the language instead of flashing the wrong one; this takes a few milliseconds.
  if (!settings) return null
  return (
    <LocalizationProvider setting={settings.language}>
      {window.location.hash === '#settings' ? <SettingsView /> : <Widget settings={settings} />}
    </LocalizationProvider>
  )
}
