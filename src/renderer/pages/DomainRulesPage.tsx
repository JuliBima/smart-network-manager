import React, { useState } from 'react'
import { useDomainRules } from '../hooks/useStore'
import { v4 as uuidv4 } from 'uuid'
import type { DomainRule } from '../../shared/types'

const DEFAULT_RULE: DomainRule = { id: '', pattern: '', targetNetwork: 'development', enabled: true }

export default function DomainRulesPage() {
  const { rules, saveRule, removeRule } = useDomainRules()
  const [editing, setEditing] = useState<DomainRule | null>(null)
  const [form, setForm] = useState<DomainRule>(DEFAULT_RULE)

  const startNew = () => {
    const r = { ...DEFAULT_RULE, id: uuidv4() }
    setForm(r); setEditing(r)
  }

  const startEdit = (rule: DomainRule) => { setForm({ ...rule }); setEditing(rule) }

  const handleSave = async () => { await saveRule(form); setEditing(null) }
  const handleDelete = async (id: string) => { await removeRule(id); if (editing?.id === id) setEditing(null) }
  const handleToggle = async (rule: DomainRule) => saveRule({ ...rule, enabled: !rule.enabled })

  return (
    <div style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Domain & IP Rules</h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-muted)', marginTop: '0.2rem' }}>
            Patterns: exact domain, wildcard (*.internal), CIDR (10.168.0.0/16), or port (:5432).
          </p>
        </div>
        <button className="btn btn-primary" onClick={startNew}>Add Rule</button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {rules.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.85rem' }}>
            No domain rules configured.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Pattern', 'Target', 'Note', 'Enabled', ''].map(h => (
                  <th key={h} style={{ padding: '0.65rem 1rem', textAlign: 'left', color: 'var(--color-muted)', fontWeight: 500, fontSize: '0.75rem' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rules.map(rule => (
                <tr key={rule.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.65rem 1rem', fontFamily: 'monospace', fontSize: '0.82rem' }}>{rule.pattern}</td>
                  <td style={{ padding: '0.65rem 1rem' }}>
                    <span className={`badge badge-${rule.targetNetwork === 'development' ? 'dev' : 'default'}`}>{rule.targetNetwork}</span>
                  </td>
                  <td style={{ padding: '0.65rem 1rem', color: 'var(--color-muted)', fontSize: '0.78rem' }}>{rule.note ?? ''}</td>
                  <td style={{ padding: '0.65rem 1rem' }}>
                    <label className="toggle" aria-label={`Toggle ${rule.pattern}`}>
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

      {editing && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
            {rules.find(r => r.id === form.id) ? 'Edit Rule' : 'New Rule'}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--color-muted)', display: 'block', marginBottom: '0.3rem' }} htmlFor="pattern">
                Pattern
              </label>
              <input id="pattern" className="input" value={form.pattern} onChange={e => setForm({ ...form, pattern: e.target.value })} placeholder="e.g. *.internal or 10.168.0.0/16 or :5432" style={{ fontFamily: 'monospace' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--color-muted)', display: 'block', marginBottom: '0.3rem' }} htmlFor="target">
                Target Network
              </label>
              <select id="target" className="input" value={form.targetNetwork} onChange={e => setForm({ ...form, targetNetwork: e.target.value as 'development' | 'default' })} style={{ cursor: 'pointer' }}>
                <option value="development">Development</option>
                <option value="default">Default</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--color-muted)', display: 'block', marginBottom: '0.3rem' }} htmlFor="note">
              Note (optional)
            </label>
            <input id="note" className="input" value={form.note ?? ''} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="e.g. Internal database" />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" onClick={() => void handleSave()} disabled={!form.pattern.trim()}>Save</button>
            <button className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
