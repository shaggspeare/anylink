import Foundation
import Auth

/// Supabase sign-in (Apple, Google, emailed code). The session sits in the shared keychain, so the share
/// extension saves as the same user. Compiled into both targets.
enum AuthService {
    /// Google's browser sheet and the email's magic link come back here.
    static let redirect = URL(string: "anylink://auth-callback")!
    /// A password-reset link: same callback, and RootView asks for the new password after signing in.
    static let recoveryRedirect = URL(string: "anylink://auth-callback/recovery")!

    /// nil without `SUPABASE_URL` / `SUPABASE_ANON_KEY`: the app then runs on mock data with mock sign-in.
    static let client: AuthClient? = {
        // xcconfig treats `//` as a comment, so an unescaped value arrives as "https:" — reject anything without a host.
        guard let base = (Bundle.main.object(forInfoDictionaryKey: "SupabaseURL") as? String).flatMap(URL.init(string:)),
              base.host() != nil,
              let key = Bundle.main.object(forInfoDictionaryKey: "SupabaseAnonKey") as? String, !key.isEmpty
        else { return nil }
        let prefix = Bundle.main.object(forInfoDictionaryKey: "AppIdentifierPrefix") as? String
        return AuthClient(
            url: base.appending(path: "auth/v1"),
            headers: ["apikey": key],
            flowType: .pkce,
            redirectToURL: redirect,
            localStorage: KeychainLocalStorage(service: "com.shaggspeare.anylink.auth", accessGroup: prefix.map { "\($0)com.shaggspeare.anylink.shared" }),
            emitLocalSessionAsInitialSession: true
        )
    }()

    /// A valid access token, refreshed if it expired; nil when signed out.
    static func accessToken() async -> String? {
        try? await client?.session.accessToken
    }

    /// Whether the account signs in with Apple, alone or beside another way in.
    static var usesApple: Bool {
        client?.currentUser?.identities?.contains { $0.provider == "apple" } ?? false
    }

    static func isCallback(_ url: URL) -> Bool { url.scheme == redirect.scheme && url.host() == redirect.host() }

    /// Why the last email link didn't sign in, for the sign-in screens (UserDefaults, so every one of them sees it).
    static let linkErrorKey = "authLinkError"

    /// A link only works on the iPhone that asked for it, for the newest request, and only once.
    static func linkFailure(_ error: Error) -> String {
        let reason = (error as? AuthError)?.message ?? error.localizedDescription
        return String(localized: "That link didn't work (\(reason)). If you just confirmed your email, sign in with your password; otherwise ask for a new link.")
    }
}
