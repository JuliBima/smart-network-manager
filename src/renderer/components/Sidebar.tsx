import React from 'react'
import type { Page } from '../App'

type NavItem = { id: Page; label: string; icon: string }

const NAV: NavItem[] = [
  { id: 'dashboard',    label: 'Dashboard',         icon: '◈' },
  { id: 'app-rules',    label: 'App Rules',          icon: '⊞' },
  { id: 'domain-rules', label: 'Domain & IP Rules',  icon: '⊛' },
  { id: 'connections',  label: 'Active Connections',  icon: '⊜' },
  { id: 'logs',         label: 'Activity Logs',       icon: '≡' },
  { id: 'diagnostics',  label: 'Diagnostics',         icon: '⊕' },
  { id: 'settings',     label: 'Settings',            icon: '⊙' },
]

type Props = { activePage: Page; onNavigate: (p: Page) => void }

export default function Sidebar({ activePage, onNavigate }: Props) {
  return (
    <nav
      aria-label="Main navigation"
      style={{
        width: '210px',
        flexShrink: 0,
        background: 'var(--color-surface)',
        borderRight: '1px solid var(--color-border)',
        display: 'flex',
        flexDirection: 'column',
        padding: '0.75rem 0.5rem',
        gap: '2px',
      }}
    >
      {NAV.map((item) => {
        const active = activePage === item.id
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            aria-current={active ? 'page' : undefined}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.5rem 0.75rem',
              borderRadius: '7px',
              border: 'none',
              background: active ? 'rgba(124,106,245,0.15)' : 'transparent',
              color: active ? 'var(--color-accent)' : 'var(--color-muted)',
              fontSize: '0.84rem',
              fontWeight: active ? 600 : 400,
              cursor: 'pointer',
              textAlign: 'left',
              width: '100%',
              transition: 'background 150ms, color 150ms',
            }}
            onMouseEnter={(e) => {
              if (!active) {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'
                ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text)'
              }
            }}
            onMouseLeave={(e) => {
              if (!active) {
                (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
                ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-muted)'
              }
            }}
          >
            <span style={{ fontSize: '1rem', lineHeight: 1 }}>{item.icon}</span>
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}
