import SwiftUI

struct RulesView: View {
    @EnvironmentObject var manager: NetworkManager
    @State private var segment = 0

    var body: some View {
        VStack(spacing: 0) {
            Picker("", selection: $segment) {
                Text("App Rules").tag(0)
                Text("Domain & IP").tag(1)
            }
            .pickerStyle(.segmented)
            .padding(10)

            if segment == 0 {
                AppRulesListView()
            } else {
                DomainRulesListView()
            }
        }
        .background(Color(red: 0.05, green: 0.05, blue: 0.09))
    }
}

// MARK: - App Rules

struct AppRulesListView: View {
    @EnvironmentObject var manager: NetworkManager
    @State private var showAdd = false
    @State private var newName = ""
    @State private var newTarget = "default"
    @State private var showPicker = false

    var body: some View {
        VStack(spacing: 0) {

            // Add form
            if showAdd {
                VStack(spacing: 6) {
                    HStack(spacing: 6) {
                        // App name field
                        HStack(spacing: 4) {
                            TextField("App name, e.g. Discord", text: $newName)
                                .textFieldStyle(.plain)
                                .font(.system(size: 11))
                                .foregroundColor(.white)

                            // Browse installed apps
                            Button {
                                showPicker = true
                            } label: {
                                Image(systemName: "rectangle.stack.badge.plus")
                                    .font(.system(size: 11))
                                    .foregroundColor(Color(red: 0.49, green: 0.42, blue: 0.96))
                            }
                            .buttonStyle(.plain)
                            .help("Pick from installed apps")
                        }
                        .padding(.horizontal, 8)
                        .padding(.vertical, 5)
                        .background(
                            RoundedRectangle(cornerRadius: 6)
                                .fill(Color.white.opacity(0.06))
                                .overlay(RoundedRectangle(cornerRadius: 6)
                                    .stroke(Color.white.opacity(0.12), lineWidth: 1))
                        )

                        Picker("", selection: $newTarget) {
                            Text("Default").tag("default")
                            Text("Dev").tag("development")
                        }
                        .pickerStyle(.menu)
                        .frame(width: 80)
                    }

                    HStack {
                        Button("Cancel") {
                            newName = ""; showAdd = false
                        }
                        .font(.system(size: 10))
                        .foregroundColor(.white.opacity(0.4))
                        .buttonStyle(.plain)

                        Spacer()

                        Button("Add Rule") {
                            let name = newName.trimmingCharacters(in: .whitespaces)
                            guard !name.isEmpty else { return }
                            manager.appRules.append(AppRule(appName: name, targetNetwork: newTarget))
                            manager.saveAppRules()
                            manager.addLog("Rule added", detail: "\(name) → \(newTarget)", success: true)
                            newName = ""; showAdd = false
                        }
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundColor(newName.trimmingCharacters(in: .whitespaces).isEmpty
                            ? .white.opacity(0.2)
                            : Color(red: 0.49, green: 0.42, blue: 0.96))
                        .disabled(newName.trimmingCharacters(in: .whitespaces).isEmpty)
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(Color(red: 0.09, green: 0.09, blue: 0.16))

                Divider().background(Color.white.opacity(0.07))
            }

            // List
            if manager.appRules.isEmpty {
                emptyState("No app rules.", sub: "Add a rule below.")
            } else {
                ScrollView {
                    VStack(spacing: 0) {
                        ForEach(manager.appRules) { rule in
                            AppRuleRow(rule: rule) {
                                manager.appRules.removeAll { $0.id == rule.id }
                                manager.saveAppRules()
                                manager.addLog("Rule removed", detail: rule.appName, success: true)
                            } onToggle: {
                                if let i = manager.appRules.firstIndex(where: { $0.id == rule.id }) {
                                    manager.appRules[i].enabled.toggle()
                                    manager.saveAppRules()
                                }
                            }

                            Divider()
                                .background(Color.white.opacity(0.05))
                                .padding(.leading, 12)
                        }
                    }
                }
            }

            // Add button
            Divider().background(Color.white.opacity(0.07))
            Button { showAdd.toggle() } label: {
                HStack(spacing: 4) {
                    Image(systemName: showAdd ? "minus" : "plus")
                        .font(.system(size: 10, weight: .bold))
                    Text(showAdd ? "Cancel" : "Add App Rule")
                        .font(.system(size: 10, weight: .medium))
                }
                .foregroundColor(Color(red: 0.49, green: 0.42, blue: 0.96))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 7)
            }
            .buttonStyle(.plain)
            .background(Color(red: 0.07, green: 0.07, blue: 0.12))
        }
        .sheet(isPresented: $showPicker) {
            AppPickerSheet(selectedApp: Binding(
                get: { nil },
                set: { picked in
                    if let app = picked {
                        newName = app.name
                        showAdd = true
                    }
                }
            ))
        }
    }
}

struct AppRuleRow: View {
    let rule: AppRule
    let onDelete: () -> Void
    let onToggle: () -> Void

    var body: some View {
        HStack(spacing: 8) {
            // Toggle
            Button(action: onToggle) {
                Image(systemName: rule.enabled ? "checkmark.circle.fill" : "circle")
                    .font(.system(size: 14))
                    .foregroundColor(rule.enabled
                        ? Color(red: 0.49, green: 0.42, blue: 0.96)
                        : .white.opacity(0.2))
            }
            .buttonStyle(.plain)

            // Name
            Text(rule.appName)
                .font(.system(size: 11, weight: .medium))
                .foregroundColor(rule.enabled ? .white.opacity(0.85) : .white.opacity(0.3))
                .lineLimit(1)

            Spacer()

            // Network badge
            Text(rule.targetNetwork == "development" ? "DEV" : "DEFAULT")
                .font(.system(size: 9, weight: .semibold))
                .foregroundColor(rule.targetNetwork == "development"
                    ? Color(red: 0.49, green: 0.52, blue: 0.98)
                    : Color(red: 0.13, green: 0.83, blue: 0.66))
                .padding(.horizontal, 6)
                .padding(.vertical, 2)
                .background(
                    Capsule().fill(
                        (rule.targetNetwork == "development"
                            ? Color(red: 0.39, green: 0.4, blue: 0.95)
                            : Color(red: 0.13, green: 0.83, blue: 0.66))
                        .opacity(0.12)
                    )
                )

            // Delete button
            Button(action: onDelete) {
                Image(systemName: "trash")
                    .font(.system(size: 11))
                    .foregroundColor(.red.opacity(0.5))
                    .frame(width: 28, height: 28)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help("Remove rule")
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 7)
        .background(Color(red: 0.07, green: 0.07, blue: 0.12))
    }
}

// MARK: - Domain Rules

struct DomainRulesListView: View {
    @EnvironmentObject var manager: NetworkManager
    @State private var showAdd = false
    @State private var newPattern = ""
    @State private var newTarget  = "development"

    var body: some View {
        VStack(spacing: 0) {

            if showAdd {
                VStack(spacing: 6) {
                    HStack(spacing: 6) {
                        TextField("*.internal, 10.0.0.0/8, :5432", text: $newPattern)
                            .textFieldStyle(.plain)
                            .font(.system(size: 11, design: .monospaced))
                            .foregroundColor(.white)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 5)
                            .background(
                                RoundedRectangle(cornerRadius: 6)
                                    .fill(Color.white.opacity(0.06))
                                    .overlay(RoundedRectangle(cornerRadius: 6)
                                        .stroke(Color.white.opacity(0.12), lineWidth: 1))
                            )

                        Picker("", selection: $newTarget) {
                            Text("Dev").tag("development")
                            Text("Default").tag("default")
                        }
                        .pickerStyle(.menu)
                        .frame(width: 72)
                    }

                    HStack {
                        Button("Cancel") { newPattern = ""; showAdd = false }
                            .font(.system(size: 10))
                            .foregroundColor(.white.opacity(0.4))
                            .buttonStyle(.plain)

                        Spacer()

                        Button("Add") {
                            let p = newPattern.trimmingCharacters(in: .whitespaces)
                            guard !p.isEmpty else { return }
                            manager.domainRules.append(DomainRule(pattern: p, targetNetwork: newTarget))
                            manager.saveDomainRules()
                            manager.addLog("Domain rule added", detail: "\(p) → \(newTarget)", success: true)
                            newPattern = ""; showAdd = false
                        }
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundColor(newPattern.trimmingCharacters(in: .whitespaces).isEmpty
                            ? .white.opacity(0.2)
                            : Color(red: 0.49, green: 0.42, blue: 0.96))
                        .disabled(newPattern.trimmingCharacters(in: .whitespaces).isEmpty)
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(Color(red: 0.09, green: 0.09, blue: 0.16))

                Divider().background(Color.white.opacity(0.07))
            }

            if manager.domainRules.isEmpty {
                emptyState("No domain rules.", sub: "e.g. *.internal, :5432")
            } else {
                ScrollView {
                    VStack(spacing: 0) {
                        ForEach(manager.domainRules) { rule in
                            DomainRuleRow(rule: rule) {
                                manager.domainRules.removeAll { $0.id == rule.id }
                                manager.saveDomainRules()
                                manager.addLog("Domain rule removed", detail: rule.pattern, success: true)
                            } onToggle: {
                                if let i = manager.domainRules.firstIndex(where: { $0.id == rule.id }) {
                                    manager.domainRules[i].enabled.toggle()
                                    manager.saveDomainRules()
                                }
                            }

                            Divider()
                                .background(Color.white.opacity(0.05))
                                .padding(.leading, 12)
                        }
                    }
                }
            }

            Divider().background(Color.white.opacity(0.07))
            Button { showAdd.toggle() } label: {
                HStack(spacing: 4) {
                    Image(systemName: showAdd ? "minus" : "plus")
                        .font(.system(size: 10, weight: .bold))
                    Text(showAdd ? "Cancel" : "Add Domain Rule")
                        .font(.system(size: 10, weight: .medium))
                }
                .foregroundColor(Color(red: 0.49, green: 0.42, blue: 0.96))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 7)
            }
            .buttonStyle(.plain)
            .background(Color(red: 0.07, green: 0.07, blue: 0.12))
        }
    }
}

struct DomainRuleRow: View {
    let rule: DomainRule
    let onDelete: () -> Void
    let onToggle: () -> Void

    var body: some View {
        HStack(spacing: 8) {
            Button(action: onToggle) {
                Image(systemName: rule.enabled ? "checkmark.circle.fill" : "circle")
                    .font(.system(size: 14))
                    .foregroundColor(rule.enabled
                        ? Color(red: 0.49, green: 0.42, blue: 0.96)
                        : .white.opacity(0.2))
            }
            .buttonStyle(.plain)

            Text(rule.pattern)
                .font(.system(size: 11, design: .monospaced))
                .foregroundColor(rule.enabled ? .white.opacity(0.85) : .white.opacity(0.3))
                .lineLimit(1)

            Spacer()

            Text(rule.targetNetwork == "development" ? "DEV" : "DEF")
                .font(.system(size: 9, weight: .bold))
                .foregroundColor(rule.targetNetwork == "development"
                    ? Color(red: 0.49, green: 0.52, blue: 0.98)
                    : Color(red: 0.13, green: 0.83, blue: 0.66))
                .padding(.horizontal, 6)
                .padding(.vertical, 2)
                .background(
                    Capsule().fill(
                        (rule.targetNetwork == "development"
                            ? Color(red: 0.39, green: 0.4, blue: 0.95)
                            : Color(red: 0.13, green: 0.83, blue: 0.66))
                        .opacity(0.12)
                    )
                )

            Button(action: onDelete) {
                Image(systemName: "trash")
                    .font(.system(size: 11))
                    .foregroundColor(.red.opacity(0.5))
                    .frame(width: 28, height: 28)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help("Remove rule")
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 7)
        .background(Color(red: 0.07, green: 0.07, blue: 0.12))
    }
}

// MARK: - Shared

private func emptyState(_ text: String, sub: String) -> some View {
    VStack(spacing: 4) {
        Spacer()
        Text(text)
            .font(.system(size: 11))
            .foregroundColor(.white.opacity(0.25))
        Text(sub)
            .font(.system(size: 10))
            .foregroundColor(.white.opacity(0.15))
        Spacer()
    }
    .frame(maxWidth: .infinity)
    .background(Color(red: 0.05, green: 0.05, blue: 0.09))
}
