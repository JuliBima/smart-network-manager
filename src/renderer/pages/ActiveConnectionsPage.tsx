import React from 'react'
import { useStatus } from '../hooks/useStore'

export default function ActiveConnectionsPage() {
  const { status, loading, refresh } = useStatus()

  if (loading) return <div style={{ color: 'var(--color-muted)' }}>Loading...</div>

  const locks = status?.protectedConnections ?? []

  return (
    <div style={{ maxWidth: '700px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Active Connections</h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-muted)', marginTop: '0.2rem' }}>
            Connections holding a network lock. Auto-switching is blocked while these are active.
          </p>
        </div>
        <button className="btn btn-ghost" onClick={() => void refresh()}>Refresh</button>
      </div>

      <div className="card">
        {locks.length === 0 ? (
          <div style={{ padding: '2rem 0', textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.85rem' }}>
            No active connection locks.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {locks.map((lock, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0', borderBottom: '1px solid var(--color-border)' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-warn)', flexShrink: 0 }} />
                <div style={{ flex: 1, fontSize: '0.85rem', fontFamily: 'monospace' }}>{lock}</div>
                <span className="badge badge-dev">locked</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card" style={{ fontSize: '0.82rem', color: 'var(--color-muted)', lineHeight: 1.6 }}>
        <strong style={{ color: 'var(--color-text)' }}>How locks work:</strong> When the proxy detects an active connection to the development network, it acquires a lock. Auto-return and switching are paused until the lock is released. You can override this with manual mode (DEVELOPMENT or DEFAULT).
      </div>
    </div>
  )
}
