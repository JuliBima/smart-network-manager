import SwiftUI

@main
struct SmartNetworkManagerApp: App {
    @StateObject private var manager = NetworkManager()

    var body: some Scene {
        MenuBarExtra("SNM", systemImage: menuIcon) {
            ContentView().environmentObject(manager)
        }
        .menuBarExtraStyle(.window)
    }

    private var menuIcon: String {
        switch manager.mode {
        case .development: return "network.badge.shield.half.filled"
        case .default_:    return "network"
        case .auto:        return manager.currentSSID != nil ? "wifi" : "wifi.slash"
        }
    }
}
