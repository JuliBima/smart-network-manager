import React, { useState, useEffect, useRef, useCallback } from 'react'
import type { NetworkStatus, ActivityLog } from '../../shared/types'

// Injected by preload
declare global {
  interface Window {
    snm: {
      getStatus: () => Promise<NetworkStatus>
      setMode: (mode: NetworkStatus['mode']) => Promise<NetworkStatus>
      getLogs: (limit?: number) => Promise<ActivityLog[]>
      emergencyDisable: () => Promise<NetworkStatus>
      openDashboard: () => void
      onStatusChanged: (cb: (s: NetworkStatus) => void) => () => void
      onLogAdded: (cb: (l: ActivityLog) => void) => () => void
    }
  }
}

const MODE_COLORS: Record<string, string> = {
  AUTO:        '#7c6af5',
  DEVELOPMENT: '#6366f1',
  DEFAULT:     '#22d3a8',
}

const EVENT_COLORS: Record<string, string> = {
  'switch-completed':  '#22d3a8',
  'switch-failed':     '#f87171',
  'switch-blocked':    '#fbbf24',
  'switch-initiated':  '#7c6af5',
  'lock-acquired':     '#94a3b8',
  'lock-released':     '#64748b',
  'mode-changed':      '#c084fc',
  'proxy-request':     '#38bdf8',
  'auto-return':       '#22d3a8',
  'emergency-disable': '#f87171',
  'health-check':      '#475569',
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', { hour12: false })
}

function dot(color: string) {
  return (
    <span style={{
      display: 'inline-block',
      width: 7, height: 7,
      borderRadius: '50%',
      background: color,
      flexShrink: 0,
      marginTop: 1,
    }} />
  )
}

export default function PopoverApp() {
  const [status, setStatus] = useState<NetworkStatus | null>(null)
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [switching, setSwitching] = useState(false)
  const logsEndRef = useRef<HTMLDivElement>(null)
  const logsContainerRef = useRef<HTMLDivElement>(null)
  const [autoScroll, setAutoScroll] = useState(true)

  // Load initial data
  useEffect(() => {
    void window.snm.getStatus().then(setStatus)
    void window.snm.getLogs(60).then(entries => setLogs([...entries].reverse()))
  }, [])

  // Live status updates
  useEffect(() => {
    const unsub = window.snm.onStatusChanged(setStatus)
    return unsub
  }, [])

  // Live log stream
  useEffect(() => {
    const unsub = window.snm.onLogAdded((entry) => {
      setLogs(prev => {
        const next = [...prev, entry]
        return next.length > 200 ? next.slice(-200) : next
      })
    })
    return unsub
  }, [])

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll) {
      logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs, autoScroll])

  const handleScroll = useCallback(() => {
    const el = logsContainerRef.current
    if (!el) return
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 32
    setAutoScroll(atBottom)
  }, [])

  const setMode = async (mode: NetworkStatus['mode']) => {
    setSwitching(true)
    try { await window.snm.setMode(mode) }
    finally { setSwitching(false) }
  }

  const toggleEmergency = async () => {
    await window.snm.emergencyDisable()
  }

  const ssid = status?.currentSSID ?? null
  const mode = status?.mode ?? 'AUTO'
  const disabled = status?.state === 'error'
  const isDevNet = ssid?.toLowerCase().includes('development') ?? false
  const netColor = isDevNet ? 'var(--dev)' : 'var(--default)'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg)' }}>

      {/* Header */}
      <div style={{
        padding: '14px 16px 10px',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        {/* Top row: network status + dashboard button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          {/* Network indicator dot */}
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: `${netColor}18`,
            border: `1.5px solid ${netColor}44`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, flexShrink: 0,
          }}>
            {ssid ? '◈' : '○'}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: ssid ? netColor : 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {ssid ?? 'Not Connected'}
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 1 }}>
              {status?.lockedBy ? `Locked: ${status.lockedBy}` : `Mode: ${mode}`}
            </div>
          </div>

          <button
            onClick={() => window.snm.openDashboard()}
            aria-label="Open dashboard"
            style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              color: 'var(--muted)', borderRadius: 7, padding: '4px 8px',
              fontSize: 10, flexShrink: 0,
            }}
          >
            Dashboard
          </button>
        </div>

        {/* Mode buttons */}
        <div style={{ display: 'flex', gap: 5 }}>
          {(['AUTO', 'DEVELOPMENT', 'DEFAULT'] as NetworkStatus['mode'][]).map(m => {
            const active = mode === m
            const c = MODE_COLORS[m]
            return (
              <button
                key={m}
                onClick={() => !switching && void setMode(m)}
                aria-pressed={active}
                disabled={switching}
                style={{
                  flex: 1, padding: '5px 0', borderRadius: 7, fontSize: 9,
                  fontWeight: active ? 700 : 500,
                  letterSpacing: '0.04em',
                  background: active ? `${c}22` : 'transparent',
                  color: active ? c : 'var(--muted)',
                  border: `1px solid ${active ? c : 'var(--border)'}`,
                  transition: 'all 150ms',
                  opacity: switching ? 0.5 : 1,
                }}
              >
                {m}
              </button>
            )
          })}
        </div>
      </div>

      {/* Live log stream */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{
          padding: '6px 16px 4px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 9, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Live Log
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {!autoScroll && (
              <button
                onClick={() => {
                  setAutoScroll(true)
                  logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
                }}
                style={{
                  fontSize: 9, color: 'var(--accent)', background: 'transparent',
                  border: '1px solid var(--accent)', borderRadius: 4, padding: '1px 5px',
                }}
              >
                ↓ latest
              </button>
            )}
            <span style={{
              width: 6, height: 6, borderRadius: '50%',
              background: '#22d3a8',
              boxShadow: '0 0 4px #22d3a8',
              animation: 'pulse 2s infinite',
              display: 'inline-block',
            }} />
          </div>
        </div>

        <div
          ref={logsContainerRef}
          onScroll={handleScroll}
          style={{
            flex: 1,
            overflow: 'auto',
            padding: '0 12px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {logs.length === 0 ? (
            <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--muted)', fontSize: 11 }}>
              Waiting for activity...
            </div>
          ) : (
            logs.map(log => (
              <LogRow key={log.id} log={log} />
            ))
          )}
          <div ref={logsEndRef} />
        </div>
      </div>

      {/* Footer */}
      <div style={{
        padding: '8px 16px',
        borderTop: '1px solid var(--border)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 9, color: disabled ? 'var(--error)' : 'var(--muted)' }}>
          {disabled ? 'AUTO-SWITCHING DISABLED' : 'SNM running'}
        </span>
        <button
          onClick={() => void toggleEmergency()}
          style={{
            fontSize: 9, fontWeight: 600,
            background: disabled ? '#1a2a1a' : 'transparent',
            color: disabled ? '#22d3a8' : 'var(--error)',
            border: `1px solid ${disabled ? '#22d3a8' : '#7f1d1d'}`,
            borderRadius: 5, padding: '3px 8px',
          }}
        >
          {disabled ? 'Re-enable' : 'Emergency Stop'}
        </button>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  )
}

function LogRow({ log }: { log: ActivityLog }) {
  const color = EVENT_COLORS[log.event] ?? 'var(--muted)'
  const time = formatTime(log.timestamp)

  // Build a compact one-line summary
  let summary = log.event
  if (log.event === 'switch-completed' && log.toSSID) {
    summary = `→ ${log.toSSID.replace('BRI-Digital-', '').replace('BRI-Digital', 'Default')}`
  } else if (log.event === 'switch-initiated' && log.toSSID) {
    summary = `switching → ${log.toSSID.replace('BRI-Digital-', '').replace('BRI-Digital', 'Default')}`
  } else if (log.event === 'switch-failed') {
    summary = `failed: ${log.note ?? ''}`
  } else if (log.event === 'switch-blocked') {
    summary = `blocked: ${log.note ?? ''}`
  } else if (log.event === 'proxy-request') {
    summary = log.trigger ?? 'proxy'
  } else if (log.event === 'mode-changed') {
    summary = `mode → ${log.trigger.split(':').pop()?.split('→').pop() ?? ''}`
  } else if (log.event === 'lock-acquired') {
    summary = `lock: ${log.trigger.replace('lock:', '')}`
  } else if (log.event === 'lock-released') {
    summary = `unlock: ${log.trigger.replace('lock-release:', '')}`
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 6,
      padding: '3px 4px',
      borderRadius: 5,
      background: 'transparent',
    }}>
      {dot(log.success ? color : 'var(--error)')}
      <span style={{
        fontSize: 10, color: 'var(--muted)', flexShrink: 0,
        fontVariantNumeric: 'tabular-nums', paddingTop: 1,
      }}>
        {time}
      </span>
      <span style={{
        fontSize: 11, color: log.success ? 'var(--text)' : 'var(--error)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        flex: 1,
      }}>
        {summary}
      </span>
    </div>
  )
}
