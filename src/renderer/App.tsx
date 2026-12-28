import React, { useState } from 'react'
import Sidebar from './components/Sidebar'
import TitleBar from './components/TitleBar'
import Dashboard from './pages/Dashboard'
import AppRulesPage from './pages/AppRulesPage'
import DomainRulesPage from './pages/DomainRulesPage'
import ActiveConnectionsPage from './pages/ActiveConnectionsPage'
import ActivityLogsPage from './pages/ActivityLogsPage'
import DiagnosticsPage from './pages/DiagnosticsPage'
import SettingsPage from './pages/SettingsPage'

export type Page =
  | 'dashboard'
  | 'app-rules'
  | 'domain-rules'
  | 'connections'
  | 'logs'
  | 'diagnostics'
  | 'settings'

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <TitleBar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar activePage={page} onNavigate={setPage} />
        <main style={{ flex: 1, overflow: 'auto', padding: '1.5rem' }}>
          {page === 'dashboard'    && <Dashboard onNavigate={setPage} />}
          {page === 'app-rules'    && <AppRulesPage />}
          {page === 'domain-rules' && <DomainRulesPage />}
          {page === 'connections'  && <ActiveConnectionsPage />}
          {page === 'logs'         && <ActivityLogsPage />}
          {page === 'diagnostics'  && <DiagnosticsPage />}
          {page === 'settings'     && <SettingsPage />}
        </main>
      </div>
    </div>
  )
}
