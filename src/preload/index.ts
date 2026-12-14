import { contextBridge, ipcRenderer } from 'electron'
import { IpcChannel, type GlanceApi } from '@shared/ipc-contract'

// The preload exposes a small, typed API instead of `ipcRenderer` itself, so the
// renderer can only call the operations listed in GlanceApi.
const api: GlanceApi = {
  getAppInfo: () => ipcRenderer.invoke(IpcChannel.GetAppInfo),
}

contextBridge.exposeInMainWorld('api', api)
