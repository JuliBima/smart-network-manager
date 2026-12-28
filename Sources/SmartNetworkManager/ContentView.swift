import SwiftUI

// MARK: - Root popover

struct ContentView: View {
    @EnvironmentObject var manager: NetworkManager
    @State private var tab: Tab = .log

    enum Tab { case log, rules, settings }

    var body: some View {
        VStack(spacing: 0) {
            HeaderView()
            ModeBar()
            Divider().background(Color.white.opacity(0.07))
            TabBar(selected: $tab)
            Divider().background(Color.white.opacity(0.07))

            Group {
                switch tab {
                case .log:      LiveLogView()
                case .rules:    RulesView()
                case .settings: SettingsView()
                }
            }
            .frame(height: 280)

            FooterView()
        }
        .frame(width: 360)
        .background(Color(red: 0.06, green: 0.06, blue: 0.11))
        .foregroundColor(.white)
    }
}

// MARK: - Header

struct HeaderView: View {
    @EnvironmentObject var manager: NetworkManager

    var body: some View {
        HStack(spacing: 10) {
            // Network dot + name
            ZStack {
                Circle()
                    .fill(networkColor.opacity(0.15))
                    .frame(width: 36, height: 36)
                Image(systemName: manager.currentSSID != nil ? "wifi" : "wifi.slash")
                    .foregroundColor(networkColor)
                    .font(.system(size: 15, weight: .medium))
            }

            VStack(alignment: .leading, spacing: 2) {
                Text(manager.currentSSID ?? "Not Connected")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundColor(networkColor)
                    .lineLimit(1)
                Text(manager.connectionLocks.isEmpty
                     ? (manager.activeApp.isEmpty ? "Mode: \(manager.mode.rawValue)" : manager.activeApp)
                     : "Locked: \(manager.connectionLocks.first ?? "")")
                    .font(.system(size: 10))
                    .foregroundColor(.white.opacity(0.4))
            }

            Spacer()

            if manager.isSwitching {
                ProgressView().scaleEffect(0.6).frame(width: 20, height: 20)
            }

            // Quit
            Button {
                NSApplication.shared.terminate(nil)
            } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 10, weight: .medium))
                    .foregroundColor(.white.opacity(0.3))
                    .frame(width: 20, height: 20)
            }
            .buttonStyle(.plain)
            .help("Quit SNM")
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
    }

    var networkColor: Color {
        guard manager.currentSSID != nil else { return .gray }
        return manager.currentSSID?.lowercased().contains("development") == true
            ? Color(red: 0.39, green: 0.4, blue: 0.95)   // indigo
            : Color(red: 0.13, green: 0.83, blue: 0.66)  // teal
    }
}

// MARK: - Mode bar

struct ModeBar: View {
    @EnvironmentObject var manager: NetworkManager

    var body: some View {
        HStack(spacing: 6) {
            ForEach(NetworkMode.allCases, id: \.self) { m in
                ModeButton(mode: m, selected: manager.mode == m) {
                    manager.setMode(m)
                }
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 8)
    }
}

struct ModeButton: View {
    let mode: NetworkMode
    let selected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(mode.rawValue)
                .font(.system(size: 9, weight: selected ? .bold : .medium))
                .foregroundColor(selected ? activeColor : .white.opacity(0.35))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 5)
                .background(
                    RoundedRectangle(cornerRadius: 6)
                        .fill(selected ? activeColor.opacity(0.15) : Color.white.opacity(0.04))
                        .overlay(
                            RoundedRectangle(cornerRadius: 6)
                                .stroke(selected ? activeColor.opacity(0.5) : Color.white.opacity(0.08), lineWidth: 1)
                        )
                )
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? [.isSelected] : [])
    }

    var activeColor: Color {
        switch mode {
        case .auto:        return Color(red: 0.49, green: 0.42, blue: 0.96)
        case .development: return Color(red: 0.39, green: 0.40, blue: 0.95)
        case .default_:    return Color(red: 0.13, green: 0.83, blue: 0.66)
        }
    }
}

// MARK: - Tab bar

struct TabBar: View {
    @Binding var selected: ContentView.Tab

    var body: some View {
        HStack(spacing: 0) {
            TabBtn(label: "Live Log",  icon: "list.bullet.rectangle", tab: .log,      selected: $selected)
            TabBtn(label: "Rules",     icon: "slider.horizontal.3",   tab: .rules,    selected: $selected)
            TabBtn(label: "Settings",  icon: "gearshape",             tab: .settings, selected: $selected)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 4)
    }
}

struct TabBtn: View {
    let label: String
    let icon: String
    let tab: ContentView.Tab
    @Binding var selected: ContentView.Tab

    var isSelected: Bool { selected == tab }

    var body: some View {
        Button { selected = tab } label: {
            VStack(spacing: 2) {
                Image(systemName: icon)
                    .font(.system(size: 11))
                Text(label)
                    .font(.system(size: 9))
            }
            .foregroundColor(isSelected ? Color(red: 0.49, green: 0.42, blue: 0.96) : .white.opacity(0.3))
            .frame(maxWidth: .infinity)
            .padding(.vertical, 5)
            .background(
                RoundedRectangle(cornerRadius: 6)
                    .fill(isSelected ? Color(red: 0.49, green: 0.42, blue: 0.96).opacity(0.12) : .clear)
            )
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }
}

// MARK: - Footer

struct FooterView: View {
    @EnvironmentObject var manager: NetworkManager

    var body: some View {
        HStack {
            Text(manager.emergencyDisabled ? "AUTO-SWITCHING OFF" : "SNM active")
                .font(.system(size: 9))
                .foregroundColor(manager.emergencyDisabled ? Color.red.opacity(0.7) : .white.opacity(0.25))

            Spacer()

            Button {
                manager.toggleEmergency()
            } label: {
                Text(manager.emergencyDisabled ? "Re-enable" : "Emergency Stop")
                    .font(.system(size: 9, weight: .semibold))
                    .foregroundColor(manager.emergencyDisabled ? Color(red: 0.13, green: 0.83, blue: 0.66) : Color.red.opacity(0.6))
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(
                        RoundedRectangle(cornerRadius: 4)
                            .stroke(manager.emergencyDisabled ? Color(red: 0.13, green: 0.83, blue: 0.66).opacity(0.4) : Color.red.opacity(0.25), lineWidth: 1)
                    )
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 8)
        .background(Color(red: 0.05, green: 0.05, blue: 0.09))
    }
}
