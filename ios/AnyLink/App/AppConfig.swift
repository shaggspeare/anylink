import Foundation

enum AppConfig {
    static var apiBase: URL? {
        // xcconfig treats `//` as a comment, so an unescaped value arrives as "https:" — reject anything without a host.
        (Bundle.main.object(forInfoDictionaryKey: "AnyLinkAPIBase") as? String)
            .flatMap(URL.init(string:))
            .flatMap { $0.host() == nil ? nil : $0 }
    }
    /// The shared keychain group, the one Auth.swift keeps the session in.
    static var sharedKeychainGroup: String? {
        (Bundle.main.object(forInfoDictionaryKey: "AppIdentifierPrefix") as? String).map { "\($0)com.shaggspeare.anylink.shared" }
    }
    /// DEBUG builds only: `APP_ATTEST_DEV_SECRET` from Config.xcconfig, sent where App Attest isn't supported (the
    /// simulator). A server honours it only when its own APP_ATTEST_DEV_SECRET matches, which is never production.
    static var appAttestDevSecret: String? {
        #if DEBUG
        (Bundle.main.object(forInfoDictionaryKey: "AppAttestDevSecret") as? String).flatMap { $0.isEmpty ? nil : $0 }
        #else
        nil
        #endif
    }
    static var isUITesting: Bool {
        CommandLine.arguments.contains("-ui-testing")
    }
    /// Pro is on (docs/adr/0003): without it a library stays on this iPhone, with it the library lives in the account and
    /// syncs with the web. `true` parks Pro again: every account gets everything it has, and nothing is sold. Web twin:
    /// `PRO_FOR_EVERYONE` in src/lib/plan.ts, which must say the same.
    static let proForEveryone = false
    /// iCloud sync of a local library is parked for the first release: a library without Pro stays on this iPhone. To
    /// bring it back: make this `true`, uncomment the iCloud lines in
    /// project.yml, and deploy the CloudKit schema to Production first (docs/app-store-listing.md § Parked).
    static let iCloudSync = false
    /// UI tests and screenshots: the sample library as a free account, kept on this device.
    static var isFree: Bool {
        CommandLine.arguments.contains("-free")
    }
    /// UI tests: Pro has just ended on the server, so the next refresh of the Pro library is a lapse (S20).
    static var proEnds: Bool {
        CommandLine.arguments.contains("-pro-ends")
    }
    /// UI tests: the mock account hasn't answered about AI yet. Otherwise it has allowed it.
    static var aiUnanswered: Bool {
        CommandLine.arguments.contains("-onboarding") || CommandLine.arguments.contains("-ask-ai")
    }
    static var showGallery: Bool {
        CommandLine.arguments.contains("-gallery")
    }
}
