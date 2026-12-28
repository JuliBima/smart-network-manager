import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'
import type { NetworkStatus, AppMode } from '../shared/types'

contextBridge.exposeInMainWorld('snm', {
  getStatus:        ()                 => ipcRenderer.invoke(IPC.GET_STATUS),
  setMode:          (mode: AppMode)    => ipcRenderer.invoke(IPC.SET_MODE, mode),
  getLogs:          (limit?: number)   => ipcRenderer.invoke(IPC.GET_LOGS, limit),
  emergencyDisable: ()                 => ipcRenderer.invoke(IPC.EMERGENCY_DISABLE),
  openDashboard:    ()                 => ipcRenderer.send('popover:open-dashboard'),

  onStatusChanged: (cb: (s: NetworkStatus) => void) => {
    ipcRenderer.on(IPC.STATUS_CHANGED, (_e, s) => cb(s))
    return () => ipcRenderer.removeAllListeners(IPC.STATUS_CHANGED)
  },
  onLogAdded: (cb: (l: unknown) => void) => {
    ipcRenderer.on(IPC.LOG_ADDED, (_e, l) => cb(l))
    return () => ipcRenderer.removeAllListeners(IPC.LOG_ADDED)
  },
})
