/**
 * Mock network tests – run without real WiFi switching.
 * Tests the core logic: pattern matching, cooldown, lock behavior, mode locking.
 */

// Mock the wifi-manager module so no real switching happens
jest.mock('../../src/engine/wifi-manager', () => ({
  getCurrentSSID: jest.fn().mockResolvedValue('BRI-Digital'),
  getSavedNetworks: jest.fn().mockResolvedValue(['BRI-Digital', 'BRI-Digital-Development']),
  checkSSIDSaved: jest.fn().mockResolvedValue(true),
  switchToNetwork: jest.fn().mockResolvedValue({ success: true, ssid: 'BRI-Digital-Development', reason: 'domain-rule' }),
  waitForConnection: jest.fn().mockResolvedValue(true),
  watchSSID: jest.fn().mockReturnValue(() => {}),
  getWiFiStatus: jest.fn().mockResolvedValue({
    ssid: 'BRI-Digital',
    connected: true,
    interface: 'en0',
    savedNetworks: ['BRI-Digital', 'BRI-Digital-Development'],
  }),
}))

// Mock electron and store
jest.mock('electron', () => ({
  app: { getPath: jest.fn().mockReturnValue('/tmp/snm-test'), isPackaged: false },
}))

jest.mock('../../src/engine/store', () => ({
  getSetting: jest.fn((key: string) => {
    const defaults: Record<string, unknown> = {
      devSSID: 'BRI-Digital-Development',
      defaultSSID: 'BRI-Digital',
      switchingCooldownSeconds: 0,
      autoReturnEnabled: true,
      autoReturnDelaySeconds: 60,
      proxyPort: 18877,
    }
    return defaults[key]
  }),
  getAllSettings: jest.fn().mockReturnValue({
    devSSID: 'BRI-Digital-Development',
    defaultSSID: 'BRI-Digital',
    switchingCooldownSeconds: 0,
    autoReturnEnabled: true,
    autoReturnDelaySeconds: 60,
    proxyPort: 18877,
  }),
  getDomainRules: jest.fn().mockReturnValue([
    { id: '1', pattern: '*.internal', targetNetwork: 'development', enabled: true },
    { id: '2', pattern: '10.168.0.0/16', targetNetwork: 'development', enabled: true },
    { id: '3', pattern: ':5432', targetNetwork: 'development', enabled: true },
    { id: '4', pattern: 'github.com', targetNetwork: 'default', enabled: true },
  ]),
  addLog: jest.fn(),
}))

import { NetworkController } from '../../src/engine/network-controller'

describe('NetworkController', () => {
  let ctrl: NetworkController

  beforeEach(() => {
    ctrl = new NetworkController()
    // Set initial SSID
    ;(ctrl as unknown as { currentSSID: string }).currentSSID = 'BRI-Digital'
    jest.clearAllMocks()
  })

  describe('mode locking', () => {
    test('DEVELOPMENT mode blocks switch to default network', async () => {
      ctrl.setMode('DEVELOPMENT')
      const result = await ctrl.requestSwitch('BRI-Digital', 'app-rule', 'test')
      expect(result.success).toBe(false)
      expect((result as { error: string }).error).toMatch(/DEVELOPMENT/)
    })

    test('DEFAULT mode blocks switch to development network', async () => {
      ctrl.setMode('DEFAULT')
      const result = await ctrl.requestSwitch('BRI-Digital-Development', 'app-rule', 'test')
      expect(result.success).toBe(false)
      expect((result as { error: string }).error).toMatch(/DEFAULT/)
    })

    test('manual override bypasses mode lock', async () => {
      ctrl.setMode('DEVELOPMENT')
      const result = await ctrl.requestSwitch('BRI-Digital', 'manual-override', 'user')
      expect(result.success).toBe(true)
    })
  })

  describe('connection locks', () => {
    test('lock prevents auto-switching away from dev network', async () => {
      ;(ctrl as unknown as { currentSSID: string }).currentSSID = 'BRI-Digital-Development'
      const lockId = ctrl.acquireLock('DBeaver connection', 'development')

      const result = await ctrl.requestSwitch('BRI-Digital', 'auto-return', 'idle')
      expect(result.success).toBe(false)
      expect((result as { error: string }).error).toMatch(/DBeaver/)

      ctrl.releaseLock(lockId)
    })

    test('manual override bypasses connection lock', async () => {
      ;(ctrl as unknown as { currentSSID: string }).currentSSID = 'BRI-Digital-Development'
      ctrl.acquireLock('test lock', 'development')
      const result = await ctrl.requestSwitch('BRI-Digital', 'manual-override', 'user')
      expect(result.success).toBe(true)
    })

    test('releasing lock clears hasLocks()', () => {
      const id = ctrl.acquireLock('test', 'development')
      expect(ctrl.hasLocks()).toBe(true)
      ctrl.releaseLock(id)
      expect(ctrl.hasLocks()).toBe(false)
    })
  })

  describe('emergency disable', () => {
    test('emergency disable blocks all switching', async () => {
      ctrl.emergencyDisable()
      const result = await ctrl.requestSwitch('BRI-Digital-Development', 'app-rule', 'test')
      expect(result.success).toBe(false)
      expect((result as { error: string }).error).toMatch(/Emergency/)
    })

    test('re-enable allows switching again', async () => {
      ctrl.emergencyDisable()
      ctrl.emergencyEnable()
      const result = await ctrl.requestSwitch('BRI-Digital-Development', 'domain-rule', 'test')
      expect(result.success).toBe(true)
    })
  })

  describe('domain rule resolution', () => {
    test('*.internal matches subdomain', () => {
      const target = ctrl.resolveNetworkForDestination('api.internal')
      expect(target).toBe('development')
    })

    test('CIDR 10.168.0.0/16 matches address in range', () => {
      const target = ctrl.resolveNetworkForDestination('10.168.78.100')
      expect(target).toBe('development')
    })

    test('CIDR does not match out-of-range address', () => {
      const target = ctrl.resolveNetworkForDestination('192.168.1.1')
      expect(target).toBe('default')
    })

    test('port :5432 matches postgres port', () => {
      const target = ctrl.resolveNetworkForDestination('somehost', 5432)
      expect(target).toBe('development')
    })

    test('github.com routes to default', () => {
      const target = ctrl.resolveNetworkForDestination('github.com')
      expect(target).toBe('default')
    })

    test('unknown host defaults to default network', () => {
      const target = ctrl.resolveNetworkForDestination('example.com')
      expect(target).toBe('default')
    })
  })
})
