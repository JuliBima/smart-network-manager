import React from 'react'

export default function TitleBar() {
  return (
    <div
      className="titlebar-drag"
      style={{
        height: '38px',
        background: 'var(--color-bg)',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        paddingLeft: '80px',
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: '0.8rem', color: 'var(--color-muted)', fontWeight: 500 }}>
        Smart Network Manager
      </span>
    </div>
  )
}
