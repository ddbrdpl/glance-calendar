import { useSettings } from '../hooks/useBridge'
import { useTheme } from '../hooks/useTheme'
import { SettingsView } from '../settings/SettingsView'
import { Widget } from '../widget/Widget'

/** One renderer bundle, two windows: the URL hash picks the screen (see main/windows/common.ts). */
export function App() {
  const settings = useSettings()
  useTheme(settings?.theme)
  return window.location.hash === '#settings' ? <SettingsView /> : <Widget />
}
