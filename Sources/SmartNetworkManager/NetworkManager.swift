import Foundation
import SwiftUI
import Combine
import AppKit

@MainActor
final class NetworkManager: ObservableObject {

    // MARK: - Published state
    @Published var currentSSID: String?       = WiFiHelper.currentSSID()
    @Published var activeApp: String          = ""
    @Published var mode: NetworkMode          = .auto
    @Published var logs: [LogEntry]           = []
    @Published var connectionLocks: [String]  = []
    @Published var isSwitching: Bool          = false
    @Published var emergencyDisabled: Bool    = false
    @Published var settings: SNMSettings      = SNMSettings()
    @Published var appRules: [AppRule]        = []
    @Published var domainRules: [DomainRule]  = []

    // MARK: - Private
    private var ssidWatcher: Timer?
    private var lastSwitchTime: Date          = .distantPast
    private var autoReturnTask: Task<Void, Never>?
    private var appObserver: Any?

    // MARK: - Init

    init() {
        settings    = NetworkManager.loadSettings()
        appRules    = NetworkManager.loadAppRules()
        domainRules = NetworkManager.loadDomainRules()
        startWatcher()
        startAppObserver()
        addLog("SNM started", detail: currentSSID ?? "not connected", success: true)
    }

    deinit {
        ssidWatcher?.invalidate()
        autoReturnTask?.cancel()
        if let obs = appObserver {
            NSWorkspace.shared.notificationCenter.removeObserver(obs)
        }
    }

    // MARK: - App observer (NSWorkspace)

    private func startAppObserver() {
        appObserver = NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification,
            object: nil,
            queue: .main
        ) { [weak self] notification in
            guard let self,
                  let app = notification.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication,
                  let appName = app.localizedName
            else { return }

            Task { @MainActor in
                await self.handleAppActivated(appName)
            }
        }
    }

    private func handleAppActivated(_ appName: String) async {
        guard mode == .auto && !emergencyDisabled else { return }

        activeApp = appName

        // Find matching rule (case-insensitive)
        guard let rule = appRules.first(where: {
            $0.enabled && appName.lowercased().contains($0.appName.lowercased())
        }) else { return }

        let targetSSID = rule.targetNetwork == "development"
            ? settings.devSSID
            : settings.defaultSSID

        guard targetSSID != currentSSID else { return }

        addLog("App detected", detail: "\(appName) → \(rule.targetNetwork)", success: true)
        await requestSwitch(to: targetSSID, reason: "app:\(appName)")
    }

    // MARK: - SSID watcher

    private func startWatcher() {
        ssidWatcher = Timer.scheduledTimer(withTimeInterval: 2.0, repeats: true) { [weak self] _ in
            Task { @MainActor [weak self] in
                guard let self else { return }
                let ssid = WiFiHelper.currentSSID()
                if ssid != self.currentSSID {
                    self.addLog(ssid != nil ? "Connected" : "Disconnected",
                                detail: ssid ?? self.currentSSID ?? "",
                                success: true)
                    self.currentSSID = ssid
                }
            }
        }
    }

    // MARK: - Mode

    func setMode(_ newMode: NetworkMode) {
        let prev = mode
        mode = newMode
        addLog("Mode changed", detail: "\(prev.rawValue) → \(newMode.rawValue)", success: true)

        switch newMode {
        case .development:
            Task { await requestSwitch(to: settings.devSSID, reason: "mode:DEVELOPMENT") }
        case .default_:
            Task { await requestSwitch(to: settings.defaultSSID, reason: "mode:DEFAULT") }
        case .auto:
            break
        }
    }

    // MARK: - Switch

    func requestSwitch(to ssid: String, reason: String, manual: Bool = false) async {
        guard !emergencyDisabled || manual else {
            addLog("Switch blocked", detail: "Emergency disabled", success: false)
            return
        }

        // Mode lock
        if !manual {
            if mode == .development && ssid != settings.devSSID {
                addLog("Switch blocked", detail: "Mode locked to DEVELOPMENT", success: false)
                return
            }
            if mode == .default_ && ssid != settings.defaultSSID {
                addLog("Switch blocked", detail: "Mode locked to DEFAULT", success: false)
                return
            }
        }

        // Connection lock
        if !connectionLocks.isEmpty && !manual {
            addLog("Switch blocked", detail: "Active lock: \(connectionLocks.joined(separator: ", "))", success: false)
            return
        }

        // Already on target
        if currentSSID == ssid { return }

        // Cooldown
        let elapsed = Date().timeIntervalSince(lastSwitchTime)
        if elapsed < Double(settings.switchingCooldownSecs) && !manual {
            let wait = settings.switchingCooldownSecs - Int(elapsed)
            addLog("Switch blocked", detail: "Cooldown \(wait)s remaining", success: false)
            return
        }

        guard WiFiHelper.isSSIDSaved(ssid) else {
            addLog("Switch failed", detail: "\"\(ssid)\" not in saved profiles", success: false)
            return
        }

        isSwitching = true
        lastSwitchTime = Date()
        addLog("Switching", detail: "→ \(ssid) (\(reason))", success: true)

        let (ok, msg) = await Task.detached(priority: .userInitiated) {
            WiFiHelper.switchTo(ssid: ssid)
        }.value

        if ok {
            let connected = await Task.detached {
                WiFiHelper.waitFor(ssid: ssid, timeoutSecs: 15)
            }.value

            if connected {
                currentSSID = ssid
                addLog("Connected", detail: ssid, success: true)
            } else {
                addLog("Switch timeout", detail: "Did not connect to \(ssid) in 15s", success: false)
            }
        } else {
            addLog("Switch failed", detail: msg, success: false)
        }

        isSwitching = false
    }

    // MARK: - Connection locks

    func acquireLock(reason: String) {
        guard !connectionLocks.contains(reason) else { return }
        connectionLocks.append(reason)
        autoReturnTask?.cancel()
        addLog("Lock acquired", detail: reason, success: true)
    }

    func releaseLock(reason: String) {
        connectionLocks.removeAll { $0 == reason }
        addLog("Lock released", detail: reason, success: true)

        if connectionLocks.isEmpty && mode == .auto && settings.autoReturnEnabled {
            if currentSSID == settings.devSSID {
                scheduleAutoReturn()
            }
        }
    }

    // MARK: - Auto return

    private func scheduleAutoReturn() {
        autoReturnTask?.cancel()
        let delay = settings.autoReturnDelaySecs
        autoReturnTask = Task {
            try? await Task.sleep(nanoseconds: UInt64(delay) * 1_000_000_000)
            guard !Task.isCancelled else { return }
            await requestSwitch(to: settings.defaultSSID, reason: "auto-return")
        }
    }

    // MARK: - Emergency

    func toggleEmergency() {
        emergencyDisabled.toggle()
        addLog(emergencyDisabled ? "Emergency disabled" : "Re-enabled",
               detail: "", success: !emergencyDisabled)
    }

    // MARK: - Logging

    func addLog(_ event: String, detail: String, success: Bool) {
        let entry = LogEntry(timestamp: Date(), event: event, detail: detail, success: success)
        logs.insert(entry, at: 0)
        if logs.count > 300 { logs = Array(logs.prefix(300)) }
    }

    // MARK: - Persistence

    static func loadSettings() -> SNMSettings {
        guard let data = UserDefaults.standard.data(forKey: "snm.settings"),
              let s = try? JSONDecoder().decode(SNMSettings.self, from: data) else { return SNMSettings() }
        return s
    }

    func saveSettings() {
        if let data = try? JSONEncoder().encode(settings) {
            UserDefaults.standard.set(data, forKey: "snm.settings")
        }
    }

    static func loadAppRules() -> [AppRule] {
        guard let data = UserDefaults.standard.data(forKey: "snm.appRules"),
              let rules = try? JSONDecoder().decode([AppRule].self, from: data) else {
            return defaultAppRules()
        }
        return rules
    }

    func saveAppRules() {
        if let data = try? JSONEncoder().encode(appRules) {
            UserDefaults.standard.set(data, forKey: "snm.appRules")
        }
    }

    static func loadDomainRules() -> [DomainRule] {
        guard let data = UserDefaults.standard.data(forKey: "snm.domainRules"),
              let rules = try? JSONDecoder().decode([DomainRule].self, from: data) else {
            return []
        }
        return rules
    }

    func saveDomainRules() {
        if let data = try? JSONEncoder().encode(domainRules) {
            UserDefaults.standard.set(data, forKey: "snm.domainRules")
        }
    }

    private static func defaultAppRules() -> [AppRule] {
        [
            AppRule(appName: "Postman",  targetNetwork: "development"),
            AppRule(appName: "DBeaver",  targetNetwork: "development"),
            AppRule(appName: "Git",      targetNetwork: "default"),
            AppRule(appName: "Chrome",   targetNetwork: "default"),
            AppRule(appName: "VS Code",  targetNetwork: "default"),
            AppRule(appName: "Kiro",     targetNetwork: "default"),
        ]
    }
}
