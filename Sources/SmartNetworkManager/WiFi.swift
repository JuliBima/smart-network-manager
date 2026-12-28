import Foundation
import CoreWLAN

// MARK: - WiFi helper (pure Swift, no binary dependency)

enum WiFiHelper {

    static var interface: CWInterface? {
        CWWiFiClient.shared().interface(withName: "en0") ?? CWWiFiClient.shared().interfaces()?.first
    }

    static func currentSSID() -> String? {
        interface?.ssid()
    }

    static func savedSSIDs() -> [String] {
        guard let profiles = interface?.configuration()?.networkProfiles else { return [] }
        return profiles.compactMap { ($0 as? CWNetworkProfile)?.ssid }
    }

    static func isSSIDSaved(_ ssid: String) -> Bool {
        savedSSIDs().contains(ssid)
    }

    /// Switch to a saved network via networksetup. Returns (success, message).
    static func switchTo(ssid: String) -> (Bool, String) {
        // Guard: SSID must be in saved profiles
        guard isSSIDSaved(ssid) else {
            return (false, "Network \"\(ssid)\" not in saved profiles")
        }

        // Already connected
        if currentSSID() == ssid {
            return (true, "Already connected to \(ssid)")
        }

        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: "/usr/sbin/networksetup")
        proc.arguments = ["-setairportnetwork", "en0", ssid]
        let pipe = Pipe()
        proc.standardOutput = pipe
        proc.standardError  = pipe

        do { try proc.run() } catch {
            return (false, "networksetup launch failed: \(error.localizedDescription)")
        }
        proc.waitUntilExit()

        let out = String(data: pipe.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8) ?? ""
        return proc.terminationStatus == 0
            ? (true,  "Switched to \(ssid)")
            : (false, "networksetup failed: \(out.trimmingCharacters(in: .whitespacesAndNewlines))")
    }

    /// Poll until connected to ssid or timeout.
    static func waitFor(ssid: String, timeoutSecs: Int = 15) -> Bool {
        let deadline = Date().addingTimeInterval(TimeInterval(timeoutSecs))
        while Date() < deadline {
            if currentSSID() == ssid { return true }
            Thread.sleep(forTimeInterval: 0.5)
        }
        return false
    }
}
