import React, { useState } from 'react'
import { useAppRules } from '../hooks/useStore'
import { v4 as uuidv4 } from 'uuid'
import type { AppRule } from '../../shared/types'

const DEFAULT_RULE: AppRule = {
  id: '',
  appName: '',
  bundleId: '',
  targetNetwork: 'default',
  enabled: true,
  triggerOnActivity: true,
}

export default function AppRulesPage() {
  const { rules, saveRule, removeRule } = useAppRules()
  const [editing, setEditing] = useState<AppRule | null>(null)
  const [form, setForm] = useState<AppRule>(DEFAULT_RULE)

  const startNew = () => {
    setForm({ ...DEFAULT_RULE, id: uuidv4() })
    setEditing({ ...DEFAULT_RULE, id: uuidv4() })
  }

  const startEdit = (rule: AppRule) => {
    setForm({ ...rule })
    setEditing(rule)
  }

  const handleSave = async () => {
    await saveRule(form)
    setEditing(null)
  }

  const handleDelete = async (id: string) => {
    await removeRule(id)
    if (editing?.id === id) setEditing(null)
  }

  const handleToggle = async (rule: AppRule) => {
    await saveRule({ ...rule, enabled: !rule.enabled })
  }

  return (
    <div style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.1rem', fontWeight: 700 }}>App Rules</h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-muted)', marginTop: '0.2rem' }}>
            Switching only triggers when connection activity is detected, not when the app is open.
          </p>
        </div>
        <button className="btn btn-primary" onClick={startNew}>Add Rule</button>
      </div>

      {/* Rule list */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {rules.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.85rem' }}>
            No app rules configured.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['App', 'Target Network', 'Activity Only', 'Enabled', ''].map(h => (
                  <th key={h} style={{ padding: '0.65rem 1rem', textAlign: 'left', color: 'var(--color-muted)', fontWeight: 500, fontSize: '0.75rem' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.65rem 1rem', fontWeight: 500 }}>{rule.appName}</td>
                  <td style={{ padding: '0.65rem 1rem' }}>
                    <span className={`badge badge-${rule.targetNetwork === 'development' ? 'dev' : 'default'}`}>
                      {rule.targetNetwork}
                    </span>
                  </td>
                  <td style={{ padding: '0.65rem 1rem', color: 'var(--color-muted)' }}>
                    {rule.triggerOnActivity ? 'Yes' : 'No'}
                  </td>
                  <td style={{ padding: '0.65rem 1rem' }}>
                    <label className="toggle" aria-label={`Toggle ${rule.appName}`}>
                      <input type="checkbox" checked={rule.enabled} onChange={() => void handleToggle(rule)} />
                      <span className="toggle-slider" />
                    </label>
                  </td>
                  <td style={{ padding: '0.65rem 1rem' }}>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="btn btn-ghost" style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }} onClick={() => startEdit(rule)}>Edit</button>
                      <button className="btn btn-danger" style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }} onClick={() => void handleDelete(rule.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit form */}
      {editing && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{form.id === editing.id && !rules.find(r => r.id === form.id) ? 'New Rule' : 'Edit Rule'}</div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--color-muted)', display: 'block', marginBottom: '0.3rem' }} htmlFor="appName">
                App Name
              </label>
              <input id="appName" className="input" value={form.appName} onChange={e => setForm({ ...form, appName: e.target.value })} placeholder="e.g. Postman" />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--color-muted)', display: 'block', marginBottom: '0.3rem' }} htmlFor="bundleId">
                Bundle ID (optional)
              </label>
              <input id="bundleId" className="input" value={form.bundleId ?? ''} onChange={e => setForm({ ...form, bundleId: e.target.value })} placeholder="e.g. com.postmanlabs.mac" />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--color-muted)', display: 'block', marginBottom: '0.3rem' }} htmlFor="targetNetwork">
              Target Network
            </label>
            <select id="targetNetwork" className="input" value={form.targetNetwork} onChange={e => setForm({ ...form, targetNetwork: e.target.value as 'development' | 'default' })} style={{ cursor: 'pointer' }}>
              <option value="development">Development</option>
              <option value="default">Default</option>
            </select>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={form.triggerOnActivity} onChange={e => setForm({ ...form, triggerOnActivity: e.target.checked })} />
            <span style={{ fontSize: '0.84rem' }}>Only switch when connection activity is detected (recommended)</span>
          </label>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
            <button className="btn btn-primary" onClick={() => void handleSave()} disabled={!form.appName.trim()}>Save</button>
            <button className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
