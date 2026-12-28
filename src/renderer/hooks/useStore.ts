import { useState, useEffect, useCallback } from 'react'
import type { NetworkStatus, AppRule, DomainRule, ActivityLog, Settings, DiagnosticResult } from '../../shared/types'

// Typed access to window.snm (injected by preload)
declare global {
  interface Window {
    snm: {
      getStatus: () => Promise<NetworkStatus>
      setMode: (mode: NetworkStatus['mode']) => Promise<NetworkStatus>
      switchNetwork: (ssid: string) => Promise<unknown>
      getLogs: (limit?: number) => Promise<ActivityLog[]>
      getAppRules: () => Promise<AppRule[]>
      setAppRule: (rule: AppRule) => Promise<AppRule[]>
      deleteAppRule: (id: string) => Promise<AppRule[]>
      getDomainRules: () => Promise<DomainRule[]>
      setDomainRule: (rule: DomainRule) => Promise<DomainRule[]>
      deleteDomainRule: (id: string) => Promise<DomainRule[]>
      getSettings: () => Promise<Settings>
      setSettings: (s: Partial<Settings>) => Promise<Settings>
      getDiagnostics: () => Promise<DiagnosticResult>
      emergencyDisable: () => Promise<NetworkStatus>
      onStatusChanged: (cb: (status: NetworkStatus) => void) => () => void
      onLogAdded: (cb: (log: ActivityLog) => void) => () => void
    }
  }
}

export function useStatus() {
  const [status, setStatus] = useState<NetworkStatus | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const s = await window.snm.getStatus()
      setStatus(s)
    } catch (e) {
      console.error('getStatus failed', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const unsub = window.snm.onStatusChanged((s) => setStatus(s))
    return unsub
  }, [refresh])

  return { status, loading, refresh }
}

export function useLogs(limit = 100) {
  const [logs, setLogs] = useState<ActivityLog[]>([])

  const refresh = useCallback(async () => {
    const l = await window.snm.getLogs(limit)
    setLogs(l)
  }, [limit])

  useEffect(() => {
    void refresh()
    const unsub = window.snm.onLogAdded(() => void refresh())
    return unsub
  }, [refresh])

  return { logs, refresh }
}

export function useAppRules() {
  const [rules, setRules] = useState<AppRule[]>([])

  const refresh = useCallback(async () => {
    const r = await window.snm.getAppRules()
    setRules(r)
  }, [])

  const saveRule = useCallback(async (rule: AppRule) => {
    const updated = await window.snm.setAppRule(rule)
    setRules(updated)
  }, [])

  const removeRule = useCallback(async (id: string) => {
    const updated = await window.snm.deleteAppRule(id)
    setRules(updated)
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  return { rules, saveRule, removeRule, refresh }
}

export function useDomainRules() {
  const [rules, setRules] = useState<DomainRule[]>([])

  const refresh = useCallback(async () => {
    const r = await window.snm.getDomainRules()
    setRules(r)
  }, [])

  const saveRule = useCallback(async (rule: DomainRule) => {
    const updated = await window.snm.setDomainRule(rule)
    setRules(updated)
  }, [])

  const removeRule = useCallback(async (id: string) => {
    const updated = await window.snm.deleteDomainRule(id)
    setRules(updated)
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  return { rules, saveRule, removeRule, refresh }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null)

  const refresh = useCallback(async () => {
    const s = await window.snm.getSettings()
    setSettings(s)
  }, [])

  const save = useCallback(async (partial: Partial<Settings>) => {
    const updated = await window.snm.setSettings(partial)
    setSettings(updated)
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  return { settings, save, refresh }
}

export function useDiagnostics() {
  const [result, setResult] = useState<DiagnosticResult | null>(null)
  const [loading, setLoading] = useState(false)

  const run = useCallback(async () => {
    setLoading(true)
    try {
      const r = await window.snm.getDiagnostics()
      setResult(r)
    } finally {
      setLoading(false)
    }
  }, [])

  return { result, loading, run }
}
