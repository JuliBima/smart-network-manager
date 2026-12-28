import Foundation

// MARK: - Mode

enum NetworkMode: String, CaseIterable {
    case auto        = "AUTO"
    case development = "DEVELOPMENT"
    case default_    = "DEFAULT"

    var label: String { rawValue }
    var color: String {
        switch self {
        case .auto:        return "purple"
        case .development: return "indigo"
        case .default_:    return "teal"
        }
    }
}

// MARK: - Log entry

struct LogEntry: Identifiable {
    let id = UUID()
    let timestamp: Date
    let event: String
    let detail: String
    let success: Bool

    var timeString: String {
        let f = DateFormatter()
        f.dateFormat = "HH:mm:ss"
        return f.string(from: timestamp)
    }
}

// MARK: - App Rule

struct AppRule: Identifiable, Codable {
    var id: String = UUID().uuidString
    var appName: String
    var targetNetwork: String   // "development" | "default"
    var enabled: Bool = true
}

// MARK: - Domain Rule

struct DomainRule: Identifiable, Codable {
    var id: String = UUID().uuidString
    var pattern: String          // domain, CIDR, or :port
    var targetNetwork: String
    var enabled: Bool = true
    var note: String = ""
}

// MARK: - Settings

struct SNMSettings: Codable {
    var devSSID:                 String = "BRI-Digital-Development"
    var defaultSSID:             String = "BRI-Digital"
    var autoReturnEnabled:       Bool   = true
    var autoReturnDelaySecs:     Int    = 60
    var switchingCooldownSecs:   Int    = 5
    var confirmBeforeSwitch:     Bool   = false
}
