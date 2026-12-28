// Shared types used by both main process and renderer

export type NetworkProfile = {
  id: string
  name: string
  ssid: string
  type: 'development' | 'default'
}

export type AppMode = 'AUTO' | 'DEVELOPMENT' | 'DEFAULT'

export type SwitchReason =
  | 'app-rule'
  | 'domain-rule'
  | 'ip-rule'
  | 'manual-override'
  | 'mode-lock'
  | 'auto-return'
  | 'connection-protection'

export type SwitchResult =
  | { success: true; ssid: string; reason: SwitchReason }
  | { success: false; error: string; reason: SwitchReason }

export type ConnectionState =
  | 'connected'
  | 'disconnected'
  | 'switching'
  | 'waiting'
  | 'error'

export type NetworkStatus = {
  currentSSID: string | null
  state: ConnectionState
  mode: AppMode
  lockedBy: string | null       // app/rule that locked the network
  protectedConnections: string[] // active connections that prevent switching
}

export type AppRule = {
  id: string
  appName: string
  bundleId?: string
  targetNetwork: 'development' | 'default'
  enabled: boolean
  triggerOnActivity: boolean    // only switch when connection activity detected, not just open
}

export type DomainRule = {
  id: string
  pattern: string               // domain, IP, CIDR, or port (e.g. "10.168.*", "api.internal", ":5432")
  targetNetwork: 'development' | 'default'
  enabled: boolean
  note?: string
}

export type ConnectionLock = {
  id: string
  reason: string
  network: 'development' | 'default'
  lockedAt: number              // timestamp
  expiresAt?: number            // optional expiry
}

export type ActivityLog = {
  id: string
  timestamp: number
  event: LogEvent
  fromSSID: string | null
  toSSID: string | null
  trigger: string
  success: boolean
  note?: string
}

export type LogEvent =
  | 'switch-initiated'
  | 'switch-completed'
  | 'switch-failed'
  | 'switch-blocked'
  | 'lock-acquired'
  | 'lock-released'
  | 'mode-changed'
  | 'proxy-request'
  | 'health-check'
  | 'auto-return'
  | 'emergency-disable'

export type DiagnosticResult = {
  timestamp: number
  helperBinary: boolean
  wifiInterface: boolean
  currentSSID: string | null
  savedNetworks: string[]
  devSSIDSaved: boolean
  defaultSSIDSaved: boolean
  proxyRunning: boolean
  proxyPort: number
  lastSwitchResult?: SwitchResult
  errors: string[]
}

// IPC channel names (Electron main <-> renderer)
export const IPC = {
  GET_STATUS:          'snm:get-status',
  SET_MODE:            'snm:set-mode',
  SWITCH_NETWORK:      'snm:switch-network',
  GET_LOGS:            'snm:get-logs',
  GET_APP_RULES:       'snm:get-app-rules',
  SET_APP_RULE:        'snm:set-app-rule',
  DELETE_APP_RULE:     'snm:delete-app-rule',
  GET_DOMAIN_RULES:    'snm:get-domain-rules',
  SET_DOMAIN_RULE:     'snm:set-domain-rule',
  DELETE_DOMAIN_RULE:  'snm:delete-domain-rule',
  GET_SETTINGS:        'snm:get-settings',
  SET_SETTINGS:        'snm:set-settings',
  GET_DIAGNOSTICS:     'snm:get-diagnostics',
  EMERGENCY_DISABLE:   'snm:emergency-disable',
  STATUS_CHANGED:      'snm:status-changed',   // main -> renderer push
  LOG_ADDED:           'snm:log-added',         // main -> renderer push
} as const

export type Settings = {
  devSSID: string
  defaultSSID: string
  proxyPort: number
  idleTimeoutSeconds: number
  switchingCooldownSeconds: number
  autoReturnEnabled: boolean
  autoReturnDelaySeconds: number
  confirmBeforeSwitch: boolean
  showMenuBar: boolean
  launchAtLogin: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  devSSID: 'BRI-Digital-Development',
  defaultSSID: 'BRI-Digital',
  proxyPort: 18877,
  idleTimeoutSeconds: 300,
  switchingCooldownSeconds: 5,
  autoReturnEnabled: true,
  autoReturnDelaySeconds: 60,
  confirmBeforeSwitch: false,
  showMenuBar: true,
  launchAtLogin: false,
}
