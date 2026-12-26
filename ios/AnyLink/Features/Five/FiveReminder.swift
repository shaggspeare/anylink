import SwiftUI
import UserNotifications
import DesignSystem
import Store

/// One optional weekly notification that opens Five saves (S21). Off until they turn it on, which is when iOS asks.
/// Scheduled on this device: no server, no push.
@MainActor
enum FiveReminder {
    static let onKey = "five.reminder"
    /// 1 is Sunday, as `Calendar` counts.
    static let weekdayKey = "five.reminder.weekday"
    /// Minutes after midnight.
    static let minutesKey = "five.reminder.minutes"
    static let defaultWeekday = 1
    static let defaultMinutes = 10 * 60
    private static let id = "five"

    static var refused: String { String(localized: "Notifications are off for AnyLink. Turn them on in the Settings app.") }

    /// Asks iOS the first time. False if notifications are refused.
    static func turnOn() async -> Bool {
        guard (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) == true else { return false }
        schedule()
        return true
    }

    static func turnOff() {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id])
    }

    /// Replaces the one before. It repeats without the app, so it says nothing that could be out of date by then.
    static func schedule(defaults: UserDefaults = .standard) {
        let minutes = defaults.object(forKey: minutesKey) as? Int ?? defaultMinutes
        let content = UNMutableNotificationContent()
        content.title = String(localized: "Time for five saves")
        content.body = String(localized: "Open one, archive one, or leave it for later.")
        content.sound = .default
        let when = DateComponents(hour: minutes / 60, minute: minutes % 60, weekday: defaults.object(forKey: weekdayKey) as? Int ?? defaultWeekday)
        let trigger = UNCalendarNotificationTrigger(dateMatching: when, repeats: true)
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
    }
}

/// Opens Five saves from the notification. Set at launch, so a tap that starts the app counts too.
final class NotificationTaps: NSObject, UNUserNotificationCenterDelegate, Sendable {
    static let shared = NotificationTaps()

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler done: @escaping () -> Void) {
        // Through `onOpenURL`, like any other link into the app.
        Task { @MainActor in
            if let url = URL(string: "anylink://five") { await UIApplication.shared.open(url) }
        }
        done()
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler done: @escaping (UNNotificationPresentationOptions) -> Void) {
        done([.banner, .sound])
    }
}

/// The reminder's switch, day and time in Settings (S18).
struct FiveReminderSection: View {
    @Environment(LibraryStore.self) private var store
    @AppStorage(FiveReminder.onKey) private var on = false
    @AppStorage(FiveReminder.weekdayKey) private var weekday = FiveReminder.defaultWeekday
    @AppStorage(FiveReminder.minutesKey) private var minutes = FiveReminder.defaultMinutes

    private var calendar: Calendar { .autoupdatingCurrent }
    /// From the region's first day of the week.
    private var weekdays: [Int] { (0..<7).map { ($0 + calendar.firstWeekday - 1) % 7 + 1 } }
    private var time: Binding<Date> {
        Binding(
            get: { calendar.date(bySettingHour: minutes / 60, minute: minutes % 60, second: 0, of: .now) ?? .now },
            set: { minutes = calendar.component(.hour, from: $0) * 60 + calendar.component(.minute, from: $0) }
        )
    }

    var body: some View {
        Section {
            Toggle(isOn: Binding(get: { on }, set: set)) { Text("Weekly reminder").fixedSize(horizontal: false, vertical: true) }
                .tint(AL.inStock)
            if on {
                Picker("Day of the week", selection: $weekday) {
                    ForEach(weekdays, id: \.self) { Text(calendar.standaloneWeekdaySymbols[$0 - 1]).tag($0) }
                }
                DatePicker("Time", selection: time, displayedComponents: .hourAndMinute)
            }
        } header: {
            Text("Five saves").foregroundStyle(AL.ink.opacity(AL.Ink.a60))
        } footer: {
            Text("One notification a week, with a few saves to come back to.").foregroundStyle(AL.ink.opacity(AL.Ink.a60))
        }
        .onChange(of: weekday) { FiveReminder.schedule() }
        .onChange(of: minutes) { FiveReminder.schedule() }
        .task {
            // Refused since, in the Settings app.
            if on, await UNUserNotificationCenter.current().notificationSettings().authorizationStatus == .denied { set(false) }
        }
    }

    private func set(_ wanted: Bool) {
        guard wanted else {
            on = false
            FiveReminder.turnOff()
            return
        }
        Task {
            on = await FiveReminder.turnOn()
            if !on { store.toasts.show(FiveReminder.refused) }
        }
    }
}
