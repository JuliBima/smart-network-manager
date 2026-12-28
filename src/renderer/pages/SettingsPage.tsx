import React, { useState, useEffect } from 'react'
import { useSettings } from '../hooks/useStore'
import type { Settings } from '../../shared/types'

export default function SettingsPage() {
  const { settings, save } = useSettings()
  const [form, setForm] = useState<Settings | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (settings && !form) setForm({ ...settings })
  }, [settings])

  if (!form) return <div style={{ color: 'var(--color-muted)' }}>Loading...</div>

  const handleSave = async () => {
    await save(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const field = (key: keyof Settings) => ({
    value: String(form[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = form[key]
      setForm({ ...form, [key]: typeof val === 'boolean' ? e.target.checked : typeof val === 'number' ? Number(e.target.value) : e.target.value })
    },
  })

  return (
    <div style={{ maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Settings</h1>
        <p style={{ fontSize: '0.8rem', color: 'var(--color-muted)', marginTop: '0.2rem' }}>
          All changes apply immediately after saving.
        </p>
      </div>

      {/* Network SSIDs */}
      <Section title="Network Profiles">
        <Field label="Development SSID" htmlFor="devSSID">
          <input id="devSSID" className="input" {...field('devSSID')} onChange={e => setForm({ ...form, devSSID: e.target.value })} />
        </Field>
        <Field label="Default SSID" htmlFor="defaultSSID">
          <input id="defaultSSID" className="input" {...field('defaultSSID')} onChange={e => setForm({ ...form, defaultSSID: e.target.value })} />
        </Field>
      </Section>

      {/* Proxy */}
      <Section title="Local Proxy">
        <Field label="Proxy Port" htmlFor="proxyPort" hint="Configure this port in Postman and cURL.">
          <input id="proxyPort" className="input" type="number" min={1024} max={65535} {...field('proxyPort')} onChange={e => setForm({ ...form, proxyPort: Number(e.target.value) })} style={{ width: '140px' }} />
        </Field>
      </Section>

      {/* Switching behaviour */}
      <Section title="Switching Behaviour">
        <Field label="Switching Cooldown (seconds)" htmlFor="cooldown">
          <input id="cooldown" className="input" type="number" min={0} max={60} style={{ width: '100px' }}
            value={form.switchingCooldownSeconds}
            onChange={e => setForm({ ...form, switchingCooldownSeconds: Number(e.target.value) })} />
        </Field>
        <Field label="Idle Timeout (seconds)" htmlFor="idle" hint="Switch back to default after this many seconds of inactivity.">
          <input id="idle" className="input" type="number" min={30} style={{ width: '100px' }}
            value={form.idleTimeoutSeconds}
            onChange={e => setForm({ ...form, idleTimeoutSeconds: Number(e.target.value) })} />
        </Field>
        <ToggleField label="Auto-return to default network" checked={form.autoReturnEnabled} onChange={v => setForm({ ...form, autoReturnEnabled: v })} id="autoReturn" />
        {form.autoReturnEnabled && (
          <Field label="Auto-return delay (seconds)" htmlFor="returnDelay">
            <input id="returnDelay" className="input" type="number" min={5} style={{ width: '100px' }}
              value={form.autoReturnDelaySeconds}
              onChange={e => setForm({ ...form, autoReturnDelaySeconds: Number(e.target.value) })} />
          </Field>
        )}
        <ToggleField label="Confirm before switching" checked={form.confirmBeforeSwitch} onChange={v => setForm({ ...form, confirmBeforeSwitch: v })} id="confirmSwitch" />
      </Section>

      {/* App behaviour */}
      <Section title="Application">
        <ToggleField label="Show menu bar icon" checked={form.showMenuBar} onChange={v => setForm({ ...form, showMenuBar: v })} id="menuBar" />
        <ToggleField label="Launch at login" checked={form.launchAtLogin} onChange={v => setForm({ ...form, launchAtLogin: v })} id="launchLogin" />
      </Section>

      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={() => void handleSave()}>Save Settings</button>
        {saved && <span style={{ color: 'var(--color-default)', fontSize: '0.82rem' }}>Saved.</span>}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.1rem' }}>{title}</div>
      {children}
    </div>
  )
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} style={{ display: 'block', fontSize: '0.84rem', fontWeight: 500, marginBottom: '0.3rem' }}>{label}</label>
      {hint && <div style={{ fontSize: '0.76rem', color: 'var(--color-muted)', marginBottom: '0.35rem' }}>{hint}</div>}
      {children}
    </div>
  )
}

function ToggleField({ label, checked, onChange, id }: { label: string; checked: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <label htmlFor={id} style={{ fontSize: '0.84rem', cursor: 'pointer' }}>{label}</label>
      <label className="toggle">
        <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
        <span className="toggle-slider" />
      </label>
    </div>
  )
}
