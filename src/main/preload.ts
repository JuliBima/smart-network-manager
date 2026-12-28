import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'
import type { AppMode, AppRule, DomainRule, Settings } from '../shared/types'

// Expose a typed API to the renderer via window.snm
contextBridge.exposeInMainWorld('snm', {
  getStatus:        ()                       => ipcRenderer.invoke(IPC.GET_STATUS),
  setMode:          (mode: AppMode)          => ipcRenderer.invoke(IPC.SET_MODE, mode),
  switchNetwork:    (ssid: string)           => ipcRenderer.invoke(IPC.SWITCH_NETWORK, ssid),
  getLogs:          (limit?: number)         => ipcRenderer.invoke(IPC.GET_LOGS, limit),
  getAppRules:      ()                       => ipcRenderer.invoke(IPC.GET_APP_RULES),
  setAppRule:       (rule: AppRule)          => ipcRenderer.invoke(IPC.SET_APP_RULE, rule),
  deleteAppRule:    (id: string)             => ipcRenderer.invoke(IPC.DELETE_APP_RULE, id),
  getDomainRules:   ()                       => ipcRenderer.invoke(IPC.GET_DOMAIN_RULES),
  setDomainRule:    (rule: DomainRule)       => ipcRenderer.invoke(IPC.SET_DOMAIN_RULE, rule),
  deleteDomainRule: (id: string)             => ipcRenderer.invoke(IPC.DELETE_DOMAIN_RULE, id),
  getSettings:      ()                       => ipcRenderer.invoke(IPC.GET_SETTINGS),
  setSettings:      (s: Partial<Settings>)   => ipcRenderer.invoke(IPC.SET_SETTINGS, s),
  getDiagnostics:   ()                       => ipcRenderer.invoke(IPC.GET_DIAGNOSTICS),
  emergencyDisable: ()                       => ipcRenderer.invoke(IPC.EMERGENCY_DISABLE),

  onStatusChanged: (cb: (status: unknown) => void) => {
    ipcRenderer.on(IPC.STATUS_CHANGED, (_e, status) => cb(status))
    return () => ipcRenderer.removeAllListeners(IPC.STATUS_CHANGED)
  },
  onLogAdded: (cb: (log: unknown) => void) => {
    ipcRenderer.on(IPC.LOG_ADDED, (_e, log) => cb(log))
    return () => ipcRenderer.removeAllListeners(IPC.LOG_ADDED)
  },
})
