import React from 'react'
import { useDiagnostics } from '../hooks/useStore'

function CheckRow({ label, pass, detail }: { label: string; pass: boolean; detail?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0', borderBottom: '1px solid var(--color-border)' }}>
      <span style={{ color: pass ? 'var(--color-default)' : 'var(--color-error)', fontWeight: 700, fontSize: '0.85rem', width: '50px', flexShrink: 0 }}>
        {pass ? 'PASS' : 'FAIL'}
      </span>
      <span style={{ flex: 1, fontSize: '0.85rem' }}>{label}</span>
      {detail && <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)', fontFamily: 'monospace' }}>{detail}</span>}
    </div>
  )
}

export default function DiagnosticsPage() {
  const { result, loading, run } = useDiagnostics()

  return (
    <div style={{ maxWidth: '700px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Diagnostics</h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-muted)', marginTop: '0.2rem' }}>Verify that all components are working correctly.</p>
        </div>
        <button className="btn btn-primary" onClick={() => void run()} disabled={loading}>
          {loading ? 'Running...' : 'Run Diagnostics'}
        </button>
      </div>

      {!result && !loading && (
        <div className="card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-muted)', fontSize: '0.85rem' }}>
          Click "Run Diagnostics" to check system status.
        </div>
      )}

      {result && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          <CheckRow label="WiFi helper binary" pass={result.helperBinary} />
          <CheckRow label="WiFi interface (en0)" pass={result.wifiInterface} detail={result.currentSSID ?? 'not connected'} />
          <CheckRow label="Development SSID saved" pass={result.devSSIDSaved} detail={result.devSSIDSaved ? 'found in profiles' : 'not in saved networks'} />
          <CheckRow label="Default SSID saved" pass={result.defaultSSIDSaved} detail={result.defaultSSIDSaved ? 'found in profiles' : 'not in saved networks'} />
          <CheckRow label="Local proxy" pass={result.proxyRunning} detail={`port ${result.proxyPort}`} />
          {result.errors.length > 0 && (
            <div style={{ padding: '0.75rem 0', marginTop: '0.5rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--color-error)', marginBottom: '0.4rem', fontWeight: 600 }}>Errors:</div>
              {result.errors.map((e, i) => (
                <div key={i} style={{ fontSize: '0.8rem', color: 'var(--color-error)', fontFamily: 'monospace' }}>{e}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {result && (
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginBottom: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Saved Networks</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {result.savedNetworks.map(n => (
              <span key={n} style={{ fontSize: '0.78rem', padding: '0.2rem 0.6rem', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '5px', fontFamily: 'monospace' }}>
                {n}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card" style={{ fontSize: '0.8rem', color: 'var(--color-muted)', lineHeight: 1.7 }}>
        <strong style={{ color: 'var(--color-text)' }}>Proxy setup for Postman:</strong><br />
        In Postman → Settings → Proxy, enable custom proxy:<br />
        <code style={{ background: 'var(--color-bg)', padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '0.82rem' }}>
          HTTP Proxy: 127.0.0.1:{result?.proxyPort ?? 18877}
        </code>
        <br /><br />
        <strong style={{ color: 'var(--color-text)' }}>Git wrapper setup:</strong><br />
        Add to ~/.zshrc:<br />
        <code style={{ background: 'var(--color-bg)', padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '0.82rem' }}>
          alias git='/Applications/Smart Network Manager.app/Contents/Resources/bin/snm-git'
        </code>
      </div>
    </div>
  )
}
