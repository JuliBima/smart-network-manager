import SwiftUI

struct LiveLogView: View {
    @EnvironmentObject var manager: NetworkManager
    @State private var autoScroll = true

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 1) {
                    ForEach(manager.logs) { entry in
                        LogRowView(entry: entry)
                            .id(entry.id)
                    }
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
            }
            .onChange(of: manager.logs.first?.id) { _ in
                if autoScroll, let first = manager.logs.first {
                    withAnimation(.easeOut(duration: 0.2)) {
                        proxy.scrollTo(first.id, anchor: .top)
                    }
                }
            }
        }
        .background(Color(red: 0.05, green: 0.05, blue: 0.09))
        .overlay(alignment: .topTrailing) {
            // Live indicator
            HStack(spacing: 4) {
                Circle()
                    .fill(Color(red: 0.13, green: 0.83, blue: 0.66))
                    .frame(width: 5, height: 5)
                    .opacity(pulsing ? 1.0 : 0.2)
                    .animation(.easeInOut(duration: 1).repeatForever(), value: pulsing)
                    .onAppear { pulsing = true }
                Text("LIVE")
                    .font(.system(size: 8, weight: .bold))
                    .foregroundColor(.white.opacity(0.25))
            }
            .padding(8)
        }
    }

    @State private var pulsing = false
}

struct LogRowView: View {
    let entry: LogEntry

    var body: some View {
        HStack(alignment: .top, spacing: 6) {
            Circle()
                .fill(entry.success ? eventColor : Color.red.opacity(0.7))
                .frame(width: 5, height: 5)
                .padding(.top, 4)

            Text(entry.timeString)
                .font(.system(size: 9, design: .monospaced))
                .foregroundColor(.white.opacity(0.3))
                .frame(width: 54, alignment: .leading)

            VStack(alignment: .leading, spacing: 1) {
                Text(entry.event)
                    .font(.system(size: 11, weight: .medium))
                    .foregroundColor(entry.success ? .white.opacity(0.85) : Color.red.opacity(0.75))
                if !entry.detail.isEmpty {
                    Text(entry.detail)
                        .font(.system(size: 10))
                        .foregroundColor(.white.opacity(0.35))
                        .lineLimit(2)
                }
            }
        }
        .padding(.vertical, 2)
    }

    var eventColor: Color {
        switch entry.event {
        case "Connected":        return Color(red: 0.13, green: 0.83, blue: 0.66)
        case "Switching":        return Color(red: 0.49, green: 0.42, blue: 0.96)
        case "Mode changed":     return Color(red: 0.75, green: 0.52, blue: 0.98)
        case "Lock acquired":    return Color.orange.opacity(0.7)
        case "Lock released":    return Color.gray
        case "SNM started":      return Color(red: 0.49, green: 0.42, blue: 0.96)
        case "Emergency disabled": return Color.red.opacity(0.7)
        case "Re-enabled":       return Color(red: 0.13, green: 0.83, blue: 0.66)
        default:                 return Color.white.opacity(0.4)
        }
    }
}
