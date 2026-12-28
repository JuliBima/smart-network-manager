import SwiftUI

struct SettingsView: View {
    @EnvironmentObject var manager: NetworkManager
    @State private var saved = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {

                Group {
                    SectionLabel("Network Profiles")
                    SettingField(label: "Development SSID", value: $manager.settings.devSSID)
                    SettingField(label: "Default SSID",     value: $manager.settings.defaultSSID)
                }

                Divider().background(Color.white.opacity(0.07))

                Group {
                    SectionLabel("Auto Return")
                    ToggleRow(label: "Return to default after dev activity",
                              value: $manager.settings.autoReturnEnabled)
                    if manager.settings.autoReturnEnabled {
                        StepperRow(label: "Delay (seconds)",
                                   value: $manager.settings.autoReturnDelaySecs,
                                   range: 10...600)
                    }
                }

                Divider().background(Color.white.opacity(0.07))

                Group {
                    SectionLabel("Switching")
                    StepperRow(label: "Cooldown (seconds)",
                               value: $manager.settings.switchingCooldownSecs,
                               range: 0...60)
                    ToggleRow(label: "Confirm before switching",
                              value: $manager.settings.confirmBeforeSwitch)
                }

                Divider().background(Color.white.opacity(0.07))

                // Manual switch buttons
                SectionLabel("Manual Switch")
                HStack(spacing: 8) {
                    ManualSwitchBtn(label: "→ Development", ssid: manager.settings.devSSID)
                    ManualSwitchBtn(label: "→ Default", ssid: manager.settings.defaultSSID)
                }

                // Save
                HStack {
                    Spacer()
                    Button {
                        manager.saveSettings()
                        saved = true
                        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { saved = false }
                    } label: {
                        Text(saved ? "Saved" : "Save Settings")
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundColor(saved ? Color(red: 0.13, green: 0.83, blue: 0.66) : .white)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 5)
                            .background(
                                RoundedRectangle(cornerRadius: 6)
                                    .fill(Color(red: 0.49, green: 0.42, blue: 0.96).opacity(saved ? 0 : 0.25))
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 6)
                                            .stroke(Color(red: 0.49, green: 0.42, blue: 0.96).opacity(0.4), lineWidth: 1)
                                    )
                            )
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(14)
        }
        .background(Color(red: 0.05, green: 0.05, blue: 0.09))
    }
}

struct SectionLabel: View {
    let text: String
    init(_ text: String) { self.text = text }
    var body: some View {
        Text(text.uppercased())
            .font(.system(size: 8, weight: .semibold))
            .foregroundColor(.white.opacity(0.25))
            .kerning(1.2)
    }
}

struct SettingField: View {
    let label: String
    @Binding var value: String

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(label).font(.system(size: 10)).foregroundColor(.white.opacity(0.45))
            TextField("", text: $value)
                .textFieldStyle(.plain)
                .font(.system(size: 11, design: .monospaced))
                .foregroundColor(.white.opacity(0.85))
                .padding(.horizontal, 8)
                .padding(.vertical, 5)
                .background(
                    RoundedRectangle(cornerRadius: 6)
                        .fill(Color.white.opacity(0.05))
                        .overlay(RoundedRectangle(cornerRadius: 6).stroke(Color.white.opacity(0.1), lineWidth: 1))
                )
        }
    }
}

struct ToggleRow: View {
    let label: String
    @Binding var value: Bool

    var body: some View {
        HStack {
            Text(label).font(.system(size: 11)).foregroundColor(.white.opacity(0.7))
            Spacer()
            Toggle("", isOn: $value)
                .toggleStyle(.switch)
                .scaleEffect(0.75)
                .frame(width: 44)
        }
    }
}

struct StepperRow: View {
    let label: String
    @Binding var value: Int
    let range: ClosedRange<Int>

    var body: some View {
        HStack {
            Text(label).font(.system(size: 11)).foregroundColor(.white.opacity(0.7))
            Spacer()
            Stepper("\(value)s", value: $value, in: range)
                .font(.system(size: 11))
                .foregroundColor(.white.opacity(0.6))
                .frame(width: 100)
        }
    }
}

struct ManualSwitchBtn: View {
    let label: String
    let ssid: String
    @EnvironmentObject var manager: NetworkManager

    var body: some View {
        Button {
            Task { await manager.requestSwitch(to: ssid, reason: "manual", manual: true) }
        } label: {
            Text(label)
                .font(.system(size: 10, weight: .medium))
                .foregroundColor(.white.opacity(0.6))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 5)
                .background(
                    RoundedRectangle(cornerRadius: 6)
                        .fill(Color.white.opacity(0.05))
                        .overlay(RoundedRectangle(cornerRadius: 6).stroke(Color.white.opacity(0.1), lineWidth: 1))
                )
        }
        .buttonStyle(.plain)
        .disabled(manager.isSwitching)
    }
}
