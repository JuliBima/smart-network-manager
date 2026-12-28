import SwiftUI
import AppKit

// MARK: - Installed app info

struct InstalledApp: Identifiable, Hashable {
    let id = UUID()
    let name: String
    let bundleId: String
    let icon: NSImage?

    static func == (lhs: InstalledApp, rhs: InstalledApp) -> Bool { lhs.name == rhs.name }
    func hash(into hasher: inout Hasher) { hasher.combine(name) }
}

// MARK: - Scanner

enum AppScanner {
    static func scan() -> [InstalledApp] {
        let fm = FileManager.default
        let dirs = [
            "/Applications",
            "\(NSHomeDirectory())/Applications",
        ]

        var apps: [InstalledApp] = []
        var seen = Set<String>()

        for dir in dirs {
            guard let items = try? fm.contentsOfDirectory(atPath: dir) else { continue }
            for item in items where item.hasSuffix(".app") {
                let path = "\(dir)/\(item)"
                let bundle = Bundle(path: path)
                let name = bundle?.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String
                    ?? bundle?.object(forInfoDictionaryKey: "CFBundleName") as? String
                    ?? item.replacingOccurrences(of: ".app", with: "")
                let bundleId = bundle?.bundleIdentifier ?? ""

                guard !seen.contains(name) else { continue }
                seen.insert(name)

                let icon = NSWorkspace.shared.icon(forFile: path)
                apps.append(InstalledApp(name: name, bundleId: bundleId, icon: icon))
            }
        }

        return apps.sorted { $0.name.lowercased() < $1.name.lowercased() }
    }
}

// MARK: - App Picker Sheet

struct AppPickerSheet: View {
    @Binding var selectedApp: InstalledApp?
    @Environment(\.dismiss) private var dismiss

    @State private var query = ""
    @State private var apps: [InstalledApp] = []
    @State private var loading = true

    var filtered: [InstalledApp] {
        query.isEmpty ? apps : apps.filter {
            $0.name.lowercased().contains(query.lowercased())
        }
    }

    var body: some View {
        VStack(spacing: 0) {
            // Search bar
            HStack(spacing: 6) {
                Image(systemName: "magnifyingglass")
                    .font(.system(size: 11))
                    .foregroundColor(.white.opacity(0.3))
                TextField("Search apps...", text: $query)
                    .textFieldStyle(.plain)
                    .font(.system(size: 12))
                    .foregroundColor(.white)
                if !query.isEmpty {
                    Button { query = "" } label: {
                        Image(systemName: "xmark.circle.fill")
                            .font(.system(size: 11))
                            .foregroundColor(.white.opacity(0.3))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(Color(red: 0.09, green: 0.09, blue: 0.16))

            Divider().background(Color.white.opacity(0.07))

            if loading {
                VStack {
                    Spacer()
                    ProgressView().scaleEffect(0.8)
                    Text("Scanning apps...")
                        .font(.system(size: 11))
                        .foregroundColor(.white.opacity(0.3))
                        .padding(.top, 6)
                    Spacer()
                }
                .frame(maxWidth: .infinity)
            } else if filtered.isEmpty {
                VStack {
                    Spacer()
                    Text("No apps found.")
                        .font(.system(size: 11))
                        .foregroundColor(.white.opacity(0.25))
                    Spacer()
                }
                .frame(maxWidth: .infinity)
            } else {
                ScrollView {
                    LazyVStack(spacing: 0) {
                        ForEach(filtered) { app in
                            AppRow(app: app) {
                                selectedApp = app
                                dismiss()
                            }
                            Divider()
                                .background(Color.white.opacity(0.05))
                                .padding(.leading, 44)
                        }
                    }
                }
            }

            Divider().background(Color.white.opacity(0.07))
            Button("Cancel") { dismiss() }
                .font(.system(size: 11))
                .foregroundColor(.white.opacity(0.4))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 8)
                .buttonStyle(.plain)
        }
        .frame(width: 340, height: 420)
        .background(Color(red: 0.07, green: 0.07, blue: 0.12))
        .onAppear {
            Task.detached(priority: .userInitiated) {
                let result = AppScanner.scan()
                await MainActor.run {
                    apps = result
                    loading = false
                }
            }
        }
    }
}

struct AppRow: View {
    let app: InstalledApp
    let onSelect: () -> Void
    @State private var hovered = false

    var body: some View {
        Button(action: onSelect) {
            HStack(spacing: 10) {
                if let icon = app.icon {
                    Image(nsImage: icon)
                        .resizable()
                        .frame(width: 24, height: 24)
                        .cornerRadius(5)
                } else {
                    RoundedRectangle(cornerRadius: 5)
                        .fill(Color.white.opacity(0.1))
                        .frame(width: 24, height: 24)
                }

                VStack(alignment: .leading, spacing: 1) {
                    Text(app.name)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundColor(.white.opacity(0.85))
                    if !app.bundleId.isEmpty {
                        Text(app.bundleId)
                            .font(.system(size: 9, design: .monospaced))
                            .foregroundColor(.white.opacity(0.25))
                    }
                }

                Spacer()

                Image(systemName: "plus.circle")
                    .font(.system(size: 13))
                    .foregroundColor(Color(red: 0.49, green: 0.42, blue: 0.96).opacity(hovered ? 1 : 0.3))
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 7)
            .background(hovered ? Color.white.opacity(0.04) : Color.clear)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .onHover { hovered = $0 }
    }
}
