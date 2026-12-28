import Foundation

// MARK: - CLI Entry Point
// Usage:
//   snm-wifi-helper status
//   snm-wifi-helper current
//   snm-wifi-helper saved
//   snm-wifi-helper switch <SSID>
//   snm-wifi-helper wait <SSID> [timeout_seconds]
//   snm-wifi-helper check <SSID>

func printUsage() {
    print("""
    Usage: snm-wifi-helper <command> [args]

    Commands:
      status              Print current SSID and connection state (JSON)
      current             Print current SSID only
      saved               Print all saved SSIDs (one per line)
      switch <SSID>       Switch to a saved WiFi network
      wait <SSID> [sec]   Wait until connected to SSID (default timeout: 15s)
      check <SSID>        Check if SSID is in saved profiles (exit 0 = yes)
    """)
}

struct StatusOutput: Encodable {
    let ssid: String?
    let connected: Bool
    let interface: String
    let savedNetworks: [String]
}

let args = CommandLine.arguments
guard args.count >= 2 else {
    printUsage()
    exit(1)
}

let command = args[1]

switch command {

case "status":
    let ssid = WiFiManager.currentSSID()
    let saved = WiFiManager.listSavedNetworks()
    let status = StatusOutput(
        ssid: ssid,
        connected: ssid != nil,
        interface: "en0",
        savedNetworks: saved
    )
    if let data = try? JSONEncoder().encode(status),
       let json = String(data: data, encoding: .utf8) {
        print(json)
    }

case "current":
    if let ssid = WiFiManager.currentSSID() {
        print(ssid)
    } else {
        print("DISCONNECTED")
        exit(1)
    }

case "saved":
    let networks = WiFiManager.listSavedNetworks()
    networks.forEach { print($0) }

case "switch":
    guard args.count >= 3 else {
        fputs("ERROR: switch requires an SSID argument\n", stderr)
        exit(1)
    }
    let ssid = args[2]
    let (success, message) = WiFiManager.switchTo(ssid: ssid)
    print(message)
    exit(success ? 0 : 1)

case "wait":
    guard args.count >= 3 else {
        fputs("ERROR: wait requires an SSID argument\n", stderr)
        exit(1)
    }
    let ssid = args[2]
    let timeout = args.count >= 4 ? Int(args[3]) ?? 15 : 15
    let connected = WiFiManager.waitForConnection(ssid: ssid, timeoutSeconds: timeout)
    if connected {
        print("CONNECTED:\(ssid)")
        exit(0)
    } else {
        print("TIMEOUT: Did not connect to \(ssid) within \(timeout)s")
        exit(1)
    }

case "check":
    guard args.count >= 3 else {
        fputs("ERROR: check requires an SSID argument\n", stderr)
        exit(1)
    }
    let ssid = args[2]
    let available = WiFiManager.checkAvailability(ssid: ssid)
    print(available ? "AVAILABLE:\(ssid)" : "NOT_SAVED:\(ssid)")
    exit(available ? 0 : 1)

default:
    fputs("Unknown command: \(command)\n", stderr)
    printUsage()
    exit(1)
}
