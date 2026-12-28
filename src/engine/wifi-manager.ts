import { execFile, spawn } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import { app } from 'electron'
import type { SwitchResult, SwitchReason, NetworkStatus, AppMode } from '../shared/types'

const execFileAsync = promisify(execFile)

function getHelperPath(): string {
  // In packaged app, binary is in Resources/bin/
  // In dev, binary is in project root bin/
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'bin', 'snm-wifi-helper')
  }
  return path.join(__dirname, '..', '..', 'bin', 'snm-wifi-helper')
}

async function runHelper(...args: string[]): Promise<{ stdout: string; stderr: string; code: number }> {
  const helperPath = getHelperPath()
  return new Promise((resolve) => {
    const proc = spawn(helperPath, args)
    let stdout = ''
    let stderr = ''
    proc.stdout.on('data', (d: Buffer) => { stdout += d.toString() })
    proc.stderr.on('data', (d: Buffer) => { stderr += d.toString() })
    proc.on('close', (code) => resolve({ stdout: stdout.trim(), stderr: stderr.trim(), code: code ?? 1 }))
    proc.on('error', (err) => resolve({ stdout: '', stderr: err.message, code: 1 }))
  })
}

export type HelperStatus = {
  ssid: string | null
  connected: boolean
  interface: string
  savedNetworks: string[]
}

export async function getWiFiStatus(): Promise<HelperStatus> {
  const result = await runHelper('status')
  if (result.code !== 0) {
    return { ssid: null, connected: false, interface: 'en0', savedNetworks: [] }
  }
  try {
    return JSON.parse(result.stdout) as HelperStatus
  } catch {
    return { ssid: null, connected: false, interface: 'en0', savedNetworks: [] }
  }
}

export async function getCurrentSSID(): Promise<string | null> {
  const result = await runHelper('current')
  if (result.code !== 0) return null
  const ssid = result.stdout
  return ssid === 'DISCONNECTED' ? null : ssid
}

export async function getSavedNetworks(): Promise<string[]> {
  const result = await runHelper('saved')
  if (result.code !== 0) return []
  return result.stdout.split('\n').filter(Boolean)
}

export async function checkSSIDSaved(ssid: string): Promise<boolean> {
  const result = await runHelper('check', ssid)
  return result.code === 0
}

export async function switchToNetwork(
  ssid: string,
  reason: SwitchReason
): Promise<SwitchResult> {
  const result = await runHelper('switch', ssid)
  if (result.code === 0) {
    return { success: true, ssid, reason }
  }
  return { success: false, error: result.stdout || result.stderr, reason }
}

export async function waitForConnection(ssid: string, timeoutSeconds = 15): Promise<boolean> {
  const result = await runHelper('wait', ssid, String(timeoutSeconds))
  return result.code === 0
}

// Poll current SSID every interval, call onChange when it changes
export function watchSSID(
  intervalMs: number,
  onChange: (ssid: string | null) => void
): () => void {
  let lastSSID: string | null | undefined = undefined

  const tick = async () => {
    const ssid = await getCurrentSSID()
    if (ssid !== lastSSID) {
      lastSSID = ssid
      onChange(ssid)
    }
  }

  const timer = setInterval(tick, intervalMs)
  tick() // immediate first check
  return () => clearInterval(timer)
}
