import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, screen } from 'electron'
import path from 'path'
import { networkController } from '../engine/network-controller'
import {
  initDatabase, getAppRules, upsertAppRule, deleteAppRule,
  getDomainRules, upsertDomainRule, deleteDomainRule,
  getLogs, addLog, getAllSettings, setSetting,
} from '../engine/store'
import { isProxyRunning, getProxyPort, startProxy, stopProxy } from '../proxy/proxy-server'
import { IPC } from '../shared/types'
import type { AppMode, AppRule, DomainRule, Settings } from '../shared/types'

let mainWindow: BrowserWindow | null = null
let popoverWindow: BrowserWindow | null = null
let tray: Tray | null = null

// ─── Path helpers ────────────────────────────────────────────────────────────
// __dirname at runtime (packaged): <app.asar>/dist/main/src/main
// __dirname at runtime (dev):      <project>/dist/main/src/main

function rendererPath(): string {
  return path.join(__dirname, '..', '..', '..', '..', 'dist', 'renderer', 'index.html')
}

function popoverPath(): string {
  return path.join(__dirname, '..', '..', '..', '..', 'dist', 'popover', 'index.html')
}

function preloadPath(): string {
  return path.join(__dirname, 'preload.js')
}

function preloadPopoverPath(): string {
  return path.join(__dirname, 'preload-popover.js')
}

// ─── Main dashboard window ────────────────────────────────────────────────────
function createMainWindow(): void {
  if (mainWindow) { mainWindow.show(); return }

  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0d0d1a',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  })

  if (process.env.NODE_ENV === 'development') {
    void mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    void mainWindow.loadFile(rendererPath())
  }

  mainWindow.once('ready-to-show', () => mainWindow?.show())
  mainWindow.on('closed', () => { mainWindow = null })
}

// ─── Popover window (menu bar panel) ─────────────────────────────────────────
const POPOVER_W = 360
const POPOVER_H = 520

function createPopoverWindow(): void {
  if (popoverWindow) return

  popoverWindow = new BrowserWindow({
    width: POPOVER_W,
    height: POPOVER_H,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    frame: false,
    backgroundColor: '#0f0f1a',
    webPreferences: {
      preload: preloadPopoverPath(),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  })

  if (process.env.NODE_ENV === 'development') {
    void popoverWindow.loadURL('http://localhost:5174')
  } else {
    void popoverWindow.loadFile(popoverPath())
  }

  // Hide when focus is lost
  popoverWindow.on('blur', () => {
    if (popoverWindow?.isVisible()) popoverWindow.hide()
  })

  popoverWindow.on('closed', () => { popoverWindow = null })
}

function togglePopover(): void {
  if (!popoverWindow) createPopoverWindow()

  if (popoverWindow?.isVisible()) {
    popoverWindow.hide()
    return
  }

  // Position below the tray icon
  const trayBounds = tray?.getBounds()
  const { workArea } = screen.getPrimaryDisplay()

  let x = trayBounds
    ? Math.round(trayBounds.x + trayBounds.width / 2 - POPOVER_W / 2)
    : Math.round(workArea.x + workArea.width / 2 - POPOVER_W / 2)

  // Keep inside screen horizontally
  x = Math.max(workArea.x, Math.min(x, workArea.x + workArea.width - POPOVER_W))

  // On macOS the menu bar is at the top — position just below it
  const y = trayBounds
    ? trayBounds.y + trayBounds.height + 4
    : workArea.y

  popoverWindow?.setPosition(x, y)
  popoverWindow?.show()
  popoverWindow?.focus()
}

// ─── Tray ─────────────────────────────────────────────────────────────────────
function buildTrayIcon(mode: string, connected: boolean): Electron.NativeImage {
  // Simple colored circle as template icon (white works in both light/dark menu bar)
  // In production replace with a proper .png in resources/
  const size = 16
  const svg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <circle cx="8" cy="8" r="6"
        fill="${connected ? (mode === 'DEVELOPMENT' ? '#6366f1' : '#22d3a8') : '#888'}"
        stroke="white" stroke-width="1.5"/>
    </svg>`
  return nativeImage.createFromDataURL(
    `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  )
}

function createTray(): void {
  const icon = buildTrayIcon('AUTO', false)
  tray = new Tray(icon)
  tray.setToolTip('Smart Network Manager')

  // Left-click = toggle popover
  tray.on('click', togglePopover)
  // Right-click = context menu
  tray.on('right-click', () => tray?.popUpContextMenu(buildContextMenu()))
}

function buildContextMenu(): Electron.Menu {
  const status = networkController.getStatus()
  return Menu.buildFromTemplate([
    { label: 'Smart Network Manager', enabled: false },
    { type: 'separator' },
    { label: status.currentSSID ?? 'Not connected', enabled: false },
    { label: `Mode: ${status.mode}`, enabled: false },
    { type: 'separator' },
    { label: 'AUTO',        type: 'radio', checked: status.mode === 'AUTO',        click: () => networkController.setMode('AUTO') },
    { label: 'DEVELOPMENT', type: 'radio', checked: status.mode === 'DEVELOPMENT', click: () => networkController.setMode('DEVELOPMENT') },
    { label: 'DEFAULT',     type: 'radio', checked: status.mode === 'DEFAULT',     click: () => networkController.setMode('DEFAULT') },
    { type: 'separator' },
    { label: 'Open Dashboard', click: createMainWindow },
    { type: 'separator' },
    { label: status.state === 'error' ? 'Re-enable SNM' : 'Emergency Stop',
      click: () => { networkController.isDisabled() ? networkController.emergencyEnable() : networkController.emergencyDisable() }},
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ])
}

function updateTray(): void {
  if (!tray) return
  const status = networkController.getStatus()
  const connected = !!status.currentSSID
  tray.setImage(buildTrayIcon(status.mode, connected))
  tray.setToolTip(`SNM – ${status.currentSSID ?? 'disconnected'} [${status.mode}]`)
}

// ─── IPC handlers ─────────────────────────────────────────────────────────────
function registerIPC(): void {
  ipcMain.handle(IPC.GET_STATUS,        ()            => networkController.getStatus())
  ipcMain.handle(IPC.SET_MODE,          (_e, m: AppMode) => { networkController.setMode(m); return networkController.getStatus() })
  ipcMain.handle(IPC.SWITCH_NETWORK,    (_e, ssid: string) => networkController.requestSwitch(ssid, 'manual-override', 'user:manual'))
  ipcMain.handle(IPC.GET_LOGS,          (_e, limit?: number) => getLogs(limit))
  ipcMain.handle(IPC.GET_APP_RULES,     () => getAppRules())
  ipcMain.handle(IPC.SET_APP_RULE,      (_e, r: AppRule)    => { upsertAppRule(r);    return getAppRules() })
  ipcMain.handle(IPC.DELETE_APP_RULE,   (_e, id: string)    => { deleteAppRule(id);   return getAppRules() })
  ipcMain.handle(IPC.GET_DOMAIN_RULES,  () => getDomainRules())
  ipcMain.handle(IPC.SET_DOMAIN_RULE,   (_e, r: DomainRule) => { upsertDomainRule(r); return getDomainRules() })
  ipcMain.handle(IPC.DELETE_DOMAIN_RULE,(_e, id: string)    => { deleteDomainRule(id);return getDomainRules() })
  ipcMain.handle(IPC.GET_SETTINGS,      () => getAllSettings())
  ipcMain.handle(IPC.SET_SETTINGS, (_e, s: Partial<Settings>) => {
    for (const [k, v] of Object.entries(s)) setSetting(k as keyof Settings, v as never)
    return getAllSettings()
  })
  ipcMain.handle(IPC.GET_DIAGNOSTICS,   () => networkController.getDiagnostics())
  ipcMain.handle(IPC.EMERGENCY_DISABLE, () => {
    networkController.isDisabled() ? networkController.emergencyEnable() : networkController.emergencyDisable()
    return networkController.getStatus()
  })

  // Popover → open dashboard
  ipcMain.on('popover:open-dashboard', () => {
    createMainWindow()
    popoverWindow?.hide()
  })
}

// ─── Status + log push to all windows ────────────────────────────────────────
function setupPush(): void {
  networkController.on('status', (status) => {
    mainWindow?.webContents.send(IPC.STATUS_CHANGED, status)
    popoverWindow?.webContents.send(IPC.STATUS_CHANGED, status)
    updateTray()
  })

  networkController.on('log', (entry) => {
    mainWindow?.webContents.send(IPC.LOG_ADDED, entry)
    popoverWindow?.webContents.send(IPC.LOG_ADDED, entry)
  })
}

// ─── Startup ──────────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  initDatabase()
  networkController.start()
  setupPush()
  registerIPC()
  createTray()
  createPopoverWindow()   // pre-create so first open is instant

  // On first launch also open main window
  createMainWindow()

  try {
    const port = await startProxy()
    if (port > 0) console.log(`[SNM] Proxy started on port ${port}`)
    else console.warn('[SNM] Proxy skipped (port in use)')
  } catch (err) {
    console.error('[SNM] Proxy error:', err)
  }
})

app.on('window-all-closed', () => {
  // Stay alive in the menu bar when all windows are closed
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (!mainWindow) createMainWindow()
})

app.on('before-quit', () => {
  networkController.stop()
  stopProxy()
})
