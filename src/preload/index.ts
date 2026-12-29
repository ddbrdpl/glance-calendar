import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { CalendarState } from '@shared/calendarState'
import { IpcChannel, type GlanceApi } from '@shared/ipc-contract'
import type { Settings } from '@shared/settings'

/** Subscribes to a main → renderer push without exposing the Electron event object. */
function subscribe<T>(channel: string, listener: (payload: T) => void): () => void {
  const wrapped = (_event: IpcRendererEvent, payload: T) => listener(payload)
  ipcRenderer.on(channel, wrapped)
  return () => ipcRenderer.removeListener(channel, wrapped)
}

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
  getDay: (day) => ipcRenderer.invoke(IpcChannel.GetDay, day),
  refreshCalendars: () => ipcRenderer.invoke(IpcChannel.RefreshCalendars),
  openSettings: () => ipcRenderer.invoke(IpcChannel.OpenSettings),
  setAutoLaunch: (enabled) => ipcRenderer.invoke(IpcChannel.SetAutoLaunch, enabled),
  onCalendarState: (listener) =>
    subscribe<CalendarState>(IpcChannel.CalendarStateChanged, listener),
  onSettings: (listener) => subscribe<Settings>(IpcChannel.SettingsChanged, listener),
}

contextBridge.exposeInMainWorld('api', api)
