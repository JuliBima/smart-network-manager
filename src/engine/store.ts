import Database from 'better-sqlite3'
import path from 'path'
import { app } from 'electron'
import { v4 as uuidv4 } from 'uuid'
import type { AppRule, DomainRule, ActivityLog, Settings, LogEvent } from '../shared/types'
import { DEFAULT_SETTINGS } from '../shared/types'

let db: Database.Database

function getDbPath(): string {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'snm.db')
}

export function initDatabase(): void {
  db = new Database(getDbPath())
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_rules (
      id                TEXT PRIMARY KEY,
      app_name          TEXT NOT NULL,
      bundle_id         TEXT,
      target_network    TEXT NOT NULL CHECK(target_network IN ('development','default')),
      enabled           INTEGER NOT NULL DEFAULT 1,
      trigger_on_activity INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS domain_rules (
      id             TEXT PRIMARY KEY,
      pattern        TEXT NOT NULL,
      target_network TEXT NOT NULL CHECK(target_network IN ('development','default')),
      enabled        INTEGER NOT NULL DEFAULT 1,
      note           TEXT
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id          TEXT PRIMARY KEY,
      timestamp   INTEGER NOT NULL,
      event       TEXT NOT NULL,
      from_ssid   TEXT,
      to_ssid     TEXT,
      trigger     TEXT NOT NULL,
      success     INTEGER NOT NULL DEFAULT 1,
      note        TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_log_timestamp ON activity_log(timestamp DESC);
  `)

  seedDefaultRules()
  seedDefaultSettings()
}

function seedDefaultSettings(): void {
  const existing = db.prepare('SELECT key FROM settings WHERE key = ?').get('devSSID')
  if (existing) return

  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)')
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    insert.run(key, String(value))
  }
}

function seedDefaultRules(): void {
  const count = (db.prepare('SELECT COUNT(*) as c FROM app_rules').get() as { c: number }).c
  if (count > 0) return

  const rules: Omit<AppRule, 'id'>[] = [
    { appName: 'Postman',  bundleId: 'com.postmanlabs.mac',  targetNetwork: 'development', enabled: true, triggerOnActivity: true },
    { appName: 'DBeaver',  bundleId: 'org.jkiss.dbeaver.core.application', targetNetwork: 'development', enabled: true, triggerOnActivity: true },
    { appName: 'Git',      bundleId: undefined,               targetNetwork: 'default',     enabled: true, triggerOnActivity: true },
    { appName: 'Chrome',   bundleId: 'com.google.Chrome',     targetNetwork: 'default',     enabled: true, triggerOnActivity: true },
    { appName: 'VS Code',  bundleId: 'com.microsoft.VSCode',  targetNetwork: 'default',     enabled: true, triggerOnActivity: true },
    { appName: 'Kiro',     bundleId: 'com.amazon.kiro',       targetNetwork: 'default',     enabled: true, triggerOnActivity: true },
    { appName: 'GitHub',   bundleId: undefined,               targetNetwork: 'default',     enabled: true, triggerOnActivity: true },
  ]

  const insert = db.prepare(`
    INSERT INTO app_rules (id, app_name, bundle_id, target_network, enabled, trigger_on_activity)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  for (const rule of rules) {
    insert.run(uuidv4(), rule.appName, rule.bundleId ?? null, rule.targetNetwork, rule.enabled ? 1 : 0, rule.triggerOnActivity ? 1 : 0)
  }
}

// Settings
export function getSetting<K extends keyof Settings>(key: K): Settings[K] {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
  if (!row) return DEFAULT_SETTINGS[key]

  const defaultVal = DEFAULT_SETTINGS[key]
  if (typeof defaultVal === 'boolean') return (row.value === 'true') as Settings[K]
  if (typeof defaultVal === 'number') return Number(row.value) as Settings[K]
  return row.value as Settings[K]
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, String(value))
}

export function getAllSettings(): Settings {
  const keys = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]
  const result = {} as Settings
  for (const key of keys) {
    (result as Record<string, unknown>)[key] = getSetting(key)
  }
  return result
}

// App Rules
export function getAppRules(): AppRule[] {
  const rows = db.prepare('SELECT * FROM app_rules').all() as Array<{
    id: string; app_name: string; bundle_id: string | null
    target_network: string; enabled: number; trigger_on_activity: number
  }>
  return rows.map(r => ({
    id: r.id,
    appName: r.app_name,
    bundleId: r.bundle_id ?? undefined,
    targetNetwork: r.target_network as 'development' | 'default',
    enabled: r.enabled === 1,
    triggerOnActivity: r.trigger_on_activity === 1,
  }))
}

export function upsertAppRule(rule: AppRule): void {
  db.prepare(`
    INSERT OR REPLACE INTO app_rules (id, app_name, bundle_id, target_network, enabled, trigger_on_activity)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(rule.id || uuidv4(), rule.appName, rule.bundleId ?? null, rule.targetNetwork, rule.enabled ? 1 : 0, rule.triggerOnActivity ? 1 : 0)
}

export function deleteAppRule(id: string): void {
  db.prepare('DELETE FROM app_rules WHERE id = ?').run(id)
}

// Domain Rules
export function getDomainRules(): DomainRule[] {
  const rows = db.prepare('SELECT * FROM domain_rules').all() as Array<{
    id: string; pattern: string; target_network: string; enabled: number; note: string | null
  }>
  return rows.map(r => ({
    id: r.id,
    pattern: r.pattern,
    targetNetwork: r.target_network as 'development' | 'default',
    enabled: r.enabled === 1,
    note: r.note ?? undefined,
  }))
}

export function upsertDomainRule(rule: DomainRule): void {
  db.prepare(`
    INSERT OR REPLACE INTO domain_rules (id, pattern, target_network, enabled, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(rule.id || uuidv4(), rule.pattern, rule.targetNetwork, rule.enabled ? 1 : 0, rule.note ?? null)
}

export function deleteDomainRule(id: string): void {
  db.prepare('DELETE FROM domain_rules WHERE id = ?').run(id)
}

// Activity Log
export function addLog(entry: Omit<ActivityLog, 'id'>): ActivityLog {
  const id = uuidv4()
  db.prepare(`
    INSERT INTO activity_log (id, timestamp, event, from_ssid, to_ssid, trigger, success, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, entry.timestamp, entry.event, entry.fromSSID, entry.toSSID, entry.trigger, entry.success ? 1 : 0, entry.note ?? null)
  return { ...entry, id }
}

export function getLogs(limit = 200): ActivityLog[] {
  const rows = db.prepare(`
    SELECT * FROM activity_log ORDER BY timestamp DESC LIMIT ?
  `).all(limit) as Array<{
    id: string; timestamp: number; event: string; from_ssid: string | null
    to_ssid: string | null; trigger: string; success: number; note: string | null
  }>
  return rows.map(r => ({
    id: r.id,
    timestamp: r.timestamp,
    event: r.event as LogEvent,
    fromSSID: r.from_ssid,
    toSSID: r.to_ssid,
    trigger: r.trigger,
    success: r.success === 1,
    note: r.note ?? undefined,
  }))
}
