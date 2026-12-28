import React, { useState } from 'react'
import { useStatus, useLogs } from '../hooks/useStore'
import type { Page } from '../App'
import type { NetworkStatus } from '../../shared/types'

type Props = { onNavigate: (p: Page) => void }

function ModeButton({ mode, current, onClick }: { mode: NetworkStatus['mode']; current: string; onClick: () => void }) {
  const active = mode === current
  const colors: Record<string, string> = {
    AUTO: '#7c6af5',
    DEVELOPMENT: '#6366f1',
    DEFAULT: '#22d3a8',
  }
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: '0.6rem',
        borderRadius: '8px',
        border: `1px solid ${active ? colors[mode] : 'var(--color-border)'}`,
        background: active ? `${colors[mode]}22` : 'transparent',
        color: active ? colors[mode] : 'var(--color-muted)',
        fontWeight: active ? 700 : 500,
        fontSize: '0.8rem',
        cursor: 'pointer',
        transition: 'all 150ms',
        letterSpacing: '0.05em',
      }}
      aria-pressed={active}
    >
      {mode}
    </button>
  )
}

export default function Dashboard({ onNavigate }: Props) {
  const { status, loading } = useStatus()
  const { logs } = useLogs(5)
  const [switching, setSwitching] = useState(false)

  const handleSetMode = async (mode: NetworkStatus['mode']) => {
    setSwitching(true)
    try {
      await window.snm.setMode(mode)
    } finally {
      setSwitching(false)
    }
  }

  const handleEmergency = async () => {
    await window.snm.emergencyDisable()
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh', color: 'var(--color-muted)' }}>
        Loading...
      </div>
    )
  }

  const ssid = status?.currentSSID ?? null
  const mode = status?.mode ?? 'AUTO'
  const isDevNetwork = ssid?.toLowerCase().includes('development') ?? false
  const networkColor = isDevNetwork ? 'var(--color-dev)' : 'var(--color-default)'
  const disabled = status?.state === 'error'

  return (
    <div style={{ maxWidth: '900px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

      {/* Status hero */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', padding: '1.5rem' }}>
        {/* Network indicator */}
        <div style={{
          width: '56px', height: '56px', borderRadius: '14px',
          background: `${networkColor}18`, border: `1.5px solid ${networkColor}44`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.6rem', flexShrink: 0,
        }}>
          {ssid ? '◈' : '○'}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', marginBottom: '0.2rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Active Network
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: ssid ? networkColor : 'var(--color-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {ssid ?? 'Not Connected'}
          </div>
          {status?.lockedBy && (
            <div style={{ fontSize: '0.75rem', color: 'var(--color-warn)', marginTop: '0.2rem' }}>
              Locked by: {status.lockedBy}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.4rem' }}>
          <span className={`badge badge-${mode.toLowerCase() === 'auto' ? 'auto' : mode.toLowerCase() === 'development' ? 'dev' : 'default'}`}>
            {mode}
          </span>
          {disabled && <span className="badge badge-error">DISABLED</span>}
        </div>
      </div>

      {/* Mode selector */}
      <div className="card">
        <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.75rem' }}>
          Network Mode
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {(['AUTO', 'DEVELOPMENT', 'DEFAULT'] as NetworkStatus['mode'][]).map((m) => (
            <ModeButton key={m} mode={m} current={mode} onClick={() => void handleSetMode(m)} />
          ))}
        </div>
        <div style={{ marginTop: '0.75rem', fontSize: '0.78rem', color: 'var(--color-muted)' }}>
          {mode === 'AUTO' && 'AUTO: switches network based on detected activity and rules.'}
          {mode === 'DEVELOPMENT' && 'DEVELOPMENT: locked to development network. No auto-switching.'}
          {mode === 'DEFAULT' && 'DEFAULT: locked to default network. No auto-switching.'}
        </div>
      </div>

      {/* Quick stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
        <StatCard label="Protected Connections" value={status?.protectedConnections.length ?? 0} />
        <StatCard label="Recent Switches" value={logs.filter(l => l.event === 'switch-completed').length} />
        <StatCard label="Proxy Status" value="[REAL DATA]" note="check diagnostics" />
      </div>

      {/* Recent activity */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Recent Activity
          </div>
          <button className="btn btn-ghost" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }} onClick={() => onNavigate('logs')}>
            View All
          </button>
        </div>

        {logs.length === 0 ? (
          <div style={{ padding: '1.5rem 0', textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.85rem' }}>
            No activity yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {logs.map((log) => (
              <LogRow key={log.id} log={log} />
            ))}
          </div>
        )}
      </div>

      {/* Emergency */}
      <div className="card" style={{ borderColor: disabled ? '#7f1d1d' : 'var(--color-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Emergency {disabled ? 'Enable' : 'Disable'}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginTop: '0.2rem' }}>
              {disabled ? 'SNM is disabled. No automatic switching.' : 'Immediately stops all automatic switching.'}
            </div>
          </div>
          <button className="btn btn-danger" onClick={() => void handleEmergency()}>
            {disabled ? 'Re-enable SNM' : 'Emergency Stop'}
          </button>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--color-text)' }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)', marginTop: '0.3rem' }}>{label}</div>
      {note && <div style={{ fontSize: '0.68rem', color: 'var(--color-muted)', marginTop: '0.1rem', opacity: 0.6 }}>{note}</div>}
    </div>
  )
}

function LogRow({ log }: { log: { event: string; trigger: string; toSSID: string | null; success: boolean; timestamp: number } }) {
  const time = new Date(log.timestamp).toLocaleTimeString()
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.4rem 0', borderBottom: '1px solid var(--color-border)' }}>
      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: log.success ? 'var(--color-default)' : 'var(--color-error)', flexShrink: 0 }} />
      <div style={{ flex: 1, fontSize: '0.8rem', color: 'var(--color-text)' }}>{log.event}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>{log.trigger}</div>
      <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', flexShrink: 0 }}>{time}</div>
    </div>
  )
}
