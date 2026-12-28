import Foundation
import CoreWLAN

// MARK: - WiFi Manager

struct WiFiManager {
    static let client = CWWiFiClient.shared()

    static func currentInterface() -> CWInterface? {
        return client.interface(withName: "en0") ?? client.interfaces()?.first
    }

    static func currentSSID() -> String? {
        return currentInterface()?.ssid()
    }

    static func listSavedNetworks() -> [String] {
        guard let iface = currentInterface(),
              let profiles = iface.configuration()?.networkProfiles else { return [] }
        return profiles.compactMap { ($0 as? CWNetworkProfile)?.ssid }
    }

    static func isConnected(to ssid: String) -> Bool {
        return currentSSID() == ssid
    }

    static func checkAvailability(ssid: String) -> Bool {
        // Check if SSID is in the preferred/known networks list
        let saved = listSavedNetworks()
        return saved.contains(ssid)
    }

    // Switch to a saved network. Returns (success, message).
    static func switchTo(ssid: String) -> (Bool, String) {
        guard let iface = currentInterface() else {
            return (false, "ERROR: No WiFi interface found")
        }

        // Already connected
        if iface.ssid() == ssid {
            return (true, "ALREADY_CONNECTED:\(ssid)")
        }

        // Find the network profile in saved networks
        guard let profiles = iface.configuration()?.networkProfiles else {
            return (false, "ERROR: Cannot read network profiles")
        }

        guard profiles.compactMap({ ($0 as? CWNetworkProfile)?.ssid }).contains(ssid) else {
            return (false, "ERROR: Network \(ssid) not in saved profiles. Connect manually first.")
        }

        // Use networksetup to switch – this is the safest path on macOS 15
        // CWInterface.associate requires explicit keychain access and SIP exemption.
        // networksetup -setairportnetwork works with saved profiles using stored keychain creds.
        let result = runNetworkSetup(ssid: ssid)
        return result
    }

    private static func runNetworkSetup(ssid: String) -> (Bool, String) {
        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: "/usr/sbin/networksetup")
        proc.arguments = ["-setairportnetwork", "en0", ssid]

        let pipe = Pipe()
        let errPipe = Pipe()
        proc.standardOutput = pipe
        proc.standardError = errPipe

        do {
            try proc.run()
            proc.waitUntilExit()
        } catch {
            return (false, "ERROR: Failed to run networksetup: \(error.localizedDescription)")
        }

        let exitCode = proc.terminationStatus
        let errData = errPipe.fileHandleForReading.readDataToEndOfFile()
        let errMsg = String(data: errData, encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""

        if exitCode == 0 {
            return (true, "SWITCHED:\(ssid)")
        } else {
            return (false, "ERROR: networksetup failed (exit \(exitCode)): \(errMsg)")
        }
    }

    // Poll until connected or timeout. Returns true if connected within timeout.
    static func waitForConnection(ssid: String, timeoutSeconds: Int = 15) -> Bool {
        let deadline = Date().addingTimeInterval(TimeInterval(timeoutSeconds))
        while Date() < deadline {
            if currentSSID() == ssid {
                return true
            }
            Thread.sleep(forTimeInterval: 0.5)
        }
        return false
    }
}
