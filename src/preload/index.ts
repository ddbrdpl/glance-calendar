import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { CalendarState } from '@shared/calendarState'
import { IpcChannel, type GlanceApi } from '@shared/ipc-contract'

// The preload exposes a small, typed API instead of `ipcRenderer` itself, so the
// renderer can only call the operations listed in GlanceApi.
const api: GlanceApi = {
  getAppInfo: () => ipcRenderer.invoke(IpcChannel.GetAppInfo),
  getSettings: () => ipcRenderer.invoke(IpcChannel.GetSettings),
  updateSettings: (patch) => ipcRenderer.invoke(IpcChannel.UpdateSettings, patch),
  saveCalendar: (input) => ipcRenderer.invoke(IpcChannel.SaveCalendar, input),
  removeCalendar: (id) => ipcRenderer.invoke(IpcChannel.RemoveCalendar, id),
  testCalendarUrl: (url) => ipcRenderer.invoke(IpcChannel.TestCalendarUrl, url),
  getCalendarState: () => ipcRenderer.invoke(IpcChannel.GetCalendarState),
  refreshCalendars: () => ipcRenderer.invoke(IpcChannel.RefreshCalendars),
  onCalendarState: (listener) => {
    // Wrap the listener so the Electron event object never reaches the page.
    const wrapped = (_event: IpcRendererEvent, state: CalendarState) => listener(state)
    ipcRenderer.on(IpcChannel.CalendarStateChanged, wrapped)
    return () => ipcRenderer.removeListener(IpcChannel.CalendarStateChanged, wrapped)
  },
}

contextBridge.exposeInMainWorld('api', api)
