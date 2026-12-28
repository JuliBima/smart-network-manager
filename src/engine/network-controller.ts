import { EventEmitter } from 'events'
import { v4 as uuidv4 } from 'uuid'
import {
  switchToNetwork,
  waitForConnection,
  getCurrentSSID,
  watchSSID,
  checkSSIDSaved,
  getWiFiStatus,
} from './wifi-manager'
import { addLog, getSetting, getAllSettings, getDomainRules } from './store'
import type {
  AppMode,
  SwitchReason,
  NetworkStatus,
  ConnectionLock,
  SwitchResult,
  DiagnosticResult,
} from '../shared/types'

// Thin wrapper so every log emission also fires the 'log' event on the controller
function emitLog(ctrl: NetworkController, entry: Parameters<typeof addLog>[0]) {
  const saved = addLog(entry)
  ctrl.emit('log', saved)
  return saved
}

export class NetworkController extends EventEmitter {
  private mode: AppMode = 'AUTO'
  private currentSSID: string | null = null
  private connectionLocks: Map<string, ConnectionLock> = new Map()
  private lastSwitchTime = 0
  private disabled = false
  private stopWatcher?: () => void

  // Track auto-return timer
  private autoReturnTimer?: ReturnType<typeof setTimeout>

  start(): void {
    this.stopWatcher = watchSSID(2000, (ssid) => {
      this.currentSSID = ssid
      this.emitStatus()
    })
  }

  stop(): void {
    this.stopWatcher?.()
    this.clearAutoReturnTimer()
  }

  getMode(): AppMode { return this.mode }

  setMode(mode: AppMode): void {
    const prev = this.mode
    this.mode = mode
    addLog({
      timestamp: Date.now(),
      event: 'mode-changed',
      fromSSID: this.currentSSID,
      toSSID: null,
      trigger: `mode-change:${prev}→${mode}`,
      success: true,
    })
    this.emitStatus()

    // Immediately apply mode lock
    if (mode === 'DEVELOPMENT') {
      void this.requestSwitch(getSetting('devSSID'), 'mode-lock', 'mode:DEVELOPMENT')
    } else if (mode === 'DEFAULT') {
      void this.requestSwitch(getSetting('defaultSSID'), 'mode-lock', 'mode:DEFAULT')
    }
  }

  // Acquire a connection lock – prevents auto-return and switching away while active
  acquireLock(reason: string, network: 'development' | 'default'): string {
    const id = uuidv4()
    const lock: ConnectionLock = {
      id,
      reason,
      network,
      lockedAt: Date.now(),
    }
    this.connectionLocks.set(id, lock)
    this.clearAutoReturnTimer()
    addLog({
      timestamp: Date.now(),
      event: 'lock-acquired',
      fromSSID: this.currentSSID,
      toSSID: null,
      trigger: `lock:${reason}`,
      success: true,
    })
    this.emitStatus()
    return id
  }

  releaseLock(id: string): void {
    const lock = this.connectionLocks.get(id)
    if (!lock) return
    this.connectionLocks.delete(id)
    addLog({
      timestamp: Date.now(),
      event: 'lock-released',
      fromSSID: this.currentSSID,
      toSSID: null,
      trigger: `lock-release:${lock.reason}`,
      success: true,
    })

    // Schedule auto-return if no more dev locks and we're on dev network
    if (this.mode === 'AUTO' && this.connectionLocks.size === 0) {
      const settings = getAllSettings()
      if (settings.autoReturnEnabled && this.currentSSID === settings.devSSID) {
        this.scheduleAutoReturn(settings.autoReturnDelaySeconds)
      }
    }
    this.emitStatus()
  }

  hasLocks(): boolean {
    return this.connectionLocks.size > 0
  }

  getLocks(): ConnectionLock[] {
    return Array.from(this.connectionLocks.values())
  }

  // Core switch request – all switching goes through here
  async requestSwitch(
    targetSSID: string,
    reason: SwitchReason,
    trigger: string,
  ): Promise<SwitchResult> {
    if (this.disabled) {
      return { success: false, error: 'Emergency disable is active', reason }
    }

    // Mode lock check – runs before "already connected" so mode is enforced even when connected
    if (this.mode === 'DEVELOPMENT') {
      const devSSID = getSetting('devSSID')
      if (targetSSID !== devSSID && reason !== 'manual-override') {
        addLog({ timestamp: Date.now(), event: 'switch-blocked', fromSSID: this.currentSSID, toSSID: targetSSID, trigger, success: false, note: 'mode:DEVELOPMENT locked' })
        return { success: false, error: 'Mode is locked to DEVELOPMENT', reason }
      }
    }
    if (this.mode === 'DEFAULT') {
      const defaultSSID = getSetting('defaultSSID')
      if (targetSSID !== defaultSSID && reason !== 'manual-override') {
        addLog({ timestamp: Date.now(), event: 'switch-blocked', fromSSID: this.currentSSID, toSSID: targetSSID, trigger, success: false, note: 'mode:DEFAULT locked' })
        return { success: false, error: 'Mode is locked to DEFAULT', reason }
      }
    }

    // Already on the right network
    if (this.currentSSID === targetSSID) {
      return { success: true, ssid: targetSSID, reason }
    }

    // Connection lock – protect active dev connections
    if (this.hasLocks() && reason !== 'manual-override') {
      const devSSID = getSetting('devSSID')
      if (this.currentSSID === devSSID) {
        const lockNames = this.getLocks().map(l => l.reason).join(', ')
        addLog({ timestamp: Date.now(), event: 'switch-blocked', fromSSID: this.currentSSID, toSSID: targetSSID, trigger, success: false, note: `active-locks:${lockNames}` })
        return { success: false, error: `Active connection lock: ${lockNames}`, reason }
      }
    }

    // Cooldown check
    const cooldown = getSetting('switchingCooldownSeconds') * 1000
    const timeSinceLastSwitch = Date.now() - this.lastSwitchTime
    if (timeSinceLastSwitch < cooldown && reason !== 'manual-override') {
      return { success: false, error: `Switching cooldown active (${Math.ceil((cooldown - timeSinceLastSwitch) / 1000)}s remaining)`, reason }
    }

    // Check SSID is saved
    const isSaved = await checkSSIDSaved(targetSSID)
    if (!isSaved) {
      return { success: false, error: `Network "${targetSSID}" not in saved profiles`, reason }
    }

    // Execute switch
    this.emitStatus('switching')
    addLog({ timestamp: Date.now(), event: 'switch-initiated', fromSSID: this.currentSSID, toSSID: targetSSID, trigger, success: true })
    this.lastSwitchTime = Date.now()

    const result = await switchToNetwork(targetSSID, reason)

    if (result.success) {
      // Wait for actual connection
      const connected = await waitForConnection(targetSSID, 15)
      if (connected) {
        this.currentSSID = targetSSID
        addLog({ timestamp: Date.now(), event: 'switch-completed', fromSSID: null, toSSID: targetSSID, trigger, success: true })
        this.emitStatus()
        return result
      } else {
        addLog({ timestamp: Date.now(), event: 'switch-failed', fromSSID: null, toSSID: targetSSID, trigger, success: false, note: 'connection timeout' })
        this.emitStatus()
        return { success: false, error: 'Switch initiated but connection timed out', reason }
      }
    } else {
      addLog({ timestamp: Date.now(), event: 'switch-failed', fromSSID: this.currentSSID, toSSID: targetSSID, trigger, success: false, note: (result as { error: string }).error })
      this.emitStatus()
      return result
    }
  }

  // Route a destination (host/IP/port) to a network using domain rules
  resolveNetworkForDestination(host: string, port?: number): 'development' | 'default' {
    const rules = getDomainRules().filter(r => r.enabled)

    for (const rule of rules) {
      if (matchesPattern(rule.pattern, host, port)) {
        return rule.targetNetwork
      }
    }

    return 'default'
  }

  emergencyDisable(): void {
    this.disabled = true
    this.clearAutoReturnTimer()
    addLog({ timestamp: Date.now(), event: 'emergency-disable', fromSSID: this.currentSSID, toSSID: null, trigger: 'user:emergency-disable', success: true })
    this.emitStatus()
  }

  emergencyEnable(): void {
    this.disabled = false
    this.emitStatus()
  }

  isDisabled(): boolean { return this.disabled }

  async getDiagnostics(): Promise<DiagnosticResult> {
    const errors: string[] = []
    const status = await getWiFiStatus()
    const devSSID = getSetting('devSSID')
    const defaultSSID = getSetting('defaultSSID')

    // Lazy import to avoid circular dep
    const { isProxyRunning, getProxyPort } = await import('../proxy/proxy-server')

    return {
      timestamp: Date.now(),
      helperBinary: true,
      wifiInterface: status.connected !== undefined,
      currentSSID: status.ssid,
      savedNetworks: status.savedNetworks,
      devSSIDSaved: status.savedNetworks.includes(devSSID),
      defaultSSIDSaved: status.savedNetworks.includes(defaultSSID),
      proxyRunning: isProxyRunning(),
      proxyPort: getProxyPort() || getSetting('proxyPort'),
      errors,
    }
  }

  getStatus(): NetworkStatus {
    return {
      currentSSID: this.currentSSID,
      state: this.disabled ? 'error' : 'connected',
      mode: this.mode,
      lockedBy: this.hasLocks() ? this.getLocks()[0].reason : null,
      protectedConnections: this.getLocks().map(l => l.reason),
    }
  }

  private scheduleAutoReturn(delaySecs: number): void {
    this.clearAutoReturnTimer()
    this.autoReturnTimer = setTimeout(async () => {
      const defaultSSID = getSetting('defaultSSID')
      await this.requestSwitch(defaultSSID, 'auto-return', 'auto-return:idle')
    }, delaySecs * 1000)
  }

  private clearAutoReturnTimer(): void {
    if (this.autoReturnTimer) {
      clearTimeout(this.autoReturnTimer)
      this.autoReturnTimer = undefined
    }
  }

  private emitStatus(stateOverride?: string): void {
    const status = this.getStatus()
    if (stateOverride) {
      (status as NetworkStatus).state = stateOverride as NetworkStatus['state']
    }
    this.emit('status', status)
  }
}

function matchesPattern(pattern: string, host: string, port?: number): boolean {
  // Port pattern ":5432"
  if (pattern.startsWith(':')) {
    const p = parseInt(pattern.slice(1), 10)
    return port === p
  }

  // CIDR pattern "10.168.0.0/16"
  if (pattern.includes('/')) {
    return matchesCIDR(pattern, host)
  }

  // Wildcard pattern "*.internal" or "10.168.*"
  if (pattern.includes('*')) {
    const regex = new RegExp('^' + pattern.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$')
    return regex.test(host)
  }

  // Exact match or suffix match
  return host === pattern || host.endsWith('.' + pattern)
}

function matchesCIDR(cidr: string, ip: string): boolean {
  try {
    const [network, bits] = cidr.split('/')
    const maskBits = parseInt(bits, 10)
    const networkParts = network.split('.').map(Number)
    const ipParts = ip.split('.').map(Number)
    if (networkParts.length !== 4 || ipParts.length !== 4) return false

    const networkNum = networkParts.reduce((acc, octet) => (acc << 8) | octet, 0) >>> 0
    const ipNum = ipParts.reduce((acc, octet) => (acc << 8) | octet, 0) >>> 0
    const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0

    return (networkNum & mask) === (ipNum & mask)
  } catch {
    return false
  }
}

export const networkController = new NetworkController()
