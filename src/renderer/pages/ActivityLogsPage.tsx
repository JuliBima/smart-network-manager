import React, { useState } from 'react'
import { useLogs } from '../hooks/useStore'
import type { ActivityLog } from '../../shared/types'

const EVENT_COLORS: Record<string, string> = {
  'switch-completed': 'var(--color-default)',
  'switch-failed': 'var(--color-error)',
  'switch-blocked': 'var(--color-warn)',
  'switch-initiated': 'var(--color-accent)',
  'lock-acquired': '#94a3b8',
  'lock-released': '#64748b',
  'mode-changed': '#c084fc',
  'proxy-request': '#38bdf8',
  'health-check': '#64748b',
  'auto-return': 'var(--color-default)',
  'emergency-disable': 'var(--color-error)',
}

function LogRow({ log }: { log: ActivityLog }) {
  const time = new Date(log.timestamp).toLocaleString()
  const color = EVENT_COLORS[log.event] ?? 'var(--color-muted)'

  return (
    <tr style={{ borderBottom: '1px solid var(--color-border)', fontSize: '0.82rem' }}>
      <td style={{ padding: '0.55rem 1rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>{time}</td>
      <td style={{ padding: '0.55rem 1rem' }}>
        <span style={{ color, fontWeight: 500 }}>{log.event}</span>
      </td>
      <td style={{ padding: '0.55rem 1rem', fontFamily: 'monospace', color: 'var(--color-muted)' }}>{log.trigger}</td>
      <td style={{ padding: '0.55rem 1rem', color: 'var(--color-muted)' }}>
        {log.fromSSID ?? '—'} {log.toSSID ? `→ ${log.toSSID}` : ''}
      </td>
      <td style={{ padding: '0.55rem 1rem' }}>
        <span style={{ color: log.success ? 'var(--color-default)' : 'var(--color-error)', fontWeight: 600 }}>
          {log.success ? 'OK' : 'FAIL'}
        </span>
      </td>
      <td style={{ padding: '0.55rem 1rem', color: 'var(--color-muted)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {log.note ?? ''}
      </td>
    </tr>
  )
}

export default function ActivityLogsPage() {
  const [limit, setLimit] = useState(100)
  const { logs, refresh } = useLogs(limit)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Activity Logs</h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-muted)', marginTop: '0.2rem' }}>All network switching events and proxy activity.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select className="input" style={{ width: 'auto', cursor: 'pointer', fontSize: '0.8rem' }} value={limit} onChange={e => setLimit(Number(e.target.value))}>
            <option value={50}>Last 50</option>
            <option value={100}>Last 100</option>
            <option value={200}>Last 200</option>
          </select>
          <button className="btn btn-ghost" onClick={() => void refresh()}>Refresh</button>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'auto' }}>
        {logs.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.85rem' }}>
            No logs yet.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Time', 'Event', 'Trigger', 'Network', 'Status', 'Note'].map(h => (
                  <th key={h} style={{ padding: '0.65rem 1rem', textAlign: 'left', color: 'var(--color-muted)', fontWeight: 500, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map(log => <LogRow key={log.id} log={log} />)}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
