import SwiftUI
import AuthenticationServices
import CryptoKit
import Auth
import DesignSystem
import Store

/// S1. Sign in, as a sheet from Settings and after signing out or deleting the account: a new install opens its local
/// library with no sign-in (S0). One screen on an iPhone 17 in every language: long titles shrink to two lines, and the photo takes whatever
/// height is left. Smaller screens and larger text scroll.
struct WelcomeView: View {
    let onSignedIn: () -> Void
    var onClose: (() -> Void)?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var floating = false

    private var titleLines: Int? { typeSize.isAccessibilitySize ? nil : 2 }

    var body: some View {
        // Not ViewThatFits: its two copies of the page would each keep their own sign-in error.
        GeometryReader { screen in
            ScrollView { page.frame(minHeight: screen.size.height, alignment: .top) }
                .scrollBounceBehavior(.basedOnSize)
        }
        .background { ZStack { AL.canvas; Orbs(.addLink) }.ignoresSafeArea() }
        .onAppear {
            guard !reduceMotion else { return }
            withAnimation(.easeInOut(duration: 2.4).repeatForever()) { floating = true }
        }
    }

    private var page: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                Image(decorative: "Logo").resizable().scaledToFit().frame(width: 28, height: 28)
                Text("AnyLink").font(AL.Font.brand(17, .semibold, relativeTo: .headline)).tracking(-0.6)
            }
            .accessibilityElement(children: .combine)
            demo
            Text("Paste anything.\nWe read the rest.")
                .font(AL.Font.hero).tracking(-1.6)
                .foregroundStyle(AL.ink)
                .lineLimit(titleLines).minimumScaleFactor(0.5)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityAddTraits(.isHeader)
            HStack(alignment: .top, spacing: 12) {
                pillar("Save", "from any app's share sheet")
                pillar("Organise", "collections build themselves")
                pillar("Find", "even inside the article text")
            }
            .fixedSize(horizontal: false, vertical: true)
            Group {
                if AppConfig.proForEveryone {
                    Text("Have an account? Sign in to see the same library here and on the web.")
                } else {
                    Text("Have Pro? Sign in to see the same library here and on the web.")
                }
            }
            .font(AL.Font.lead)
            .foregroundStyle(AL.ink.opacity(AL.Ink.a75))
            .fixedSize(horizontal: false, vertical: true)
            VStack(spacing: 4) {
                SignInButtons(onSignedIn: onSignedIn)
                if let onClose {
                    Button(action: onClose) {
                        Text("Not now")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(AL.ink.opacity(AL.Ink.a60))
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .accessibilityIdentifier("sign-in-not-now")
                }
            }
        }
        .padding(.horizontal, 24)
        .padding(.top, 20)
        .padding(.bottom, onClose == nil ? 24 : 4)
    }

    private var demo: some View {
        VStack(spacing: 10) {
            Text("nasa.gov/missions/artemis/suit-cost")
                .font(.caption.monospaced())
                .fixedSize(horizontal: false, vertical: true)
                .foregroundStyle(AL.ink.opacity(AL.Ink.a75))
                .padding(.horizontal, 12).padding(.vertical, 6).frame(minHeight: 30)
                .background(AL.ink.opacity(AL.Ink.a06), in: Capsule())
            Text("↓ AnyLink reads it").font(AL.Font.eyebrow).tracking(1.47).textCase(.uppercase)
                .foregroundStyle(AL.ink.opacity(AL.Ink.a50))
            VStack(alignment: .leading, spacing: 8) {
                Color.clear.frame(minHeight: 56, idealHeight: 56, maxHeight: 120)
                    .overlay(alignment: .top) { Image("OnboardingAstronaut").resizable().scaledToFill() }
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                HStack(spacing: 6) {
                    InitialBadge(initial: "N", tint: Color(hex: 0x17181B), stripe: AL.lime, size: 14)
                    Text("nasa.gov · 6 min read").font(AL.Font.meta).foregroundStyle(AL.ink.opacity(AL.Ink.a50))
                }
                Text("A full NASA space suit costs $12 million")
                    .font(AL.Font.cardTitleL).foregroundStyle(AL.ink)
                    .lineLimit(titleLines).minimumScaleFactor(0.5)
            }
            .padding(8).padding(.bottom, 6)
            .frame(width: 290)
            .frosted(0.86, radius: 22)
            .alShadow(AL.Shadow.popover)
            .offset(y: floating ? -6 : 4)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Example: a pasted NASA link becomes a card titled A full NASA space suit costs $12 million")
        .accessibilityIdentifier("tile-welcome-demo")
    }

    private func pillar(_ title: LocalizedStringKey, _ detail: LocalizedStringKey) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            // One long word in some languages, which would otherwise break in the middle.
            Text(title).font(AL.Font.rowTitle).foregroundStyle(AL.ink).lineLimit(1).minimumScaleFactor(0.5)
            Text(detail).font(AL.Font.meta).foregroundStyle(AL.ink.opacity(AL.Ink.a55))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

/// Apple, Google and email, on Welcome. Without a Supabase config (previews, UI tests, mock builds) every button
/// signs in at once.
struct SignInButtons: View {
    let onSignedIn: () -> Void
    @ScaledMetric(relativeTo: .body) private var iconSize: CGFloat = 18
    @Environment(\.colorScheme) private var scheme
    @State private var busy = false
    @State private var emailSheet = false
    @State private var nonce = ""
    @AppStorage(AuthService.linkErrorKey) private var linkError = ""
    @State private var error: String?

    private var mock: Bool { AuthService.client == nil || AppConfig.isUITesting }

    var body: some View {
        VStack(spacing: 12) {
            if mock {
                Button(action: onSignedIn) {
                    Label("Continue with Apple", systemImage: "apple.logo")
                        .font(.body.weight(.semibold))
                        .foregroundStyle(scheme == .dark ? .black : .white)
                        .frame(maxWidth: .infinity)
                        .frame(minHeight: AL.Control.lg)
                        .background(scheme == .dark ? Color.white : Color.black, in: Capsule())
                }
            } else {
                SignInWithAppleButton(.continue) { request in
                    nonce = UUID().uuidString
                    request.requestedScopes = [.email]
                    request.nonce = SHA256.hash(data: Data(nonce.utf8)).map { String(format: "%02x", $0) }.joined()
                } onCompletion: { result in
                    Task { await apple(result) }
                }
                .signInWithAppleButtonStyle(scheme == .dark ? .white : .black)
                .frame(height: AL.Control.lg)
                .clipShape(Capsule())
            }
            wide("Continue with Google", icon: Image("GoogleLogo")) { Task { await google() } }
            wide("Continue with email", icon: Image(systemName: "envelope")) { emailSheet = true }
            if let error = error ?? (linkError.isEmpty ? nil : linkError) {
                Text(error).font(.footnote).foregroundStyle(AL.signal).accessibilityAddTraits(.updatesFrequently)
            }
        }
        .disabled(busy)
        .sheet(isPresented: $emailSheet) { EmailSignIn(onSignedIn: onSignedIn) }
    }

    private func wide(_ title: LocalizedStringKey, icon: Image, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Label { Text(title) } icon: { icon.resizable().scaledToFit().frame(width: iconSize, height: iconSize) }
                .font(.body.weight(.semibold))
                .frame(maxWidth: .infinity)
                .frame(minHeight: AL.Control.lg - 14)
        }
        .buttonStyle(.glass)
    }

    private func apple(_ result: Result<ASAuthorization, Error>) async {
        switch result {
        case .failure(let e):
            if (e as? ASAuthorizationError)?.code != .canceled { error = String(localized: "Sign in with Apple didn't work. Try again.") }
        case .success(let auth):
            let credential = auth.credential as? ASAuthorizationAppleIDCredential
            guard let token = credential?.identityToken.flatMap({ String(data: $0, encoding: .utf8) })
            else { error = String(localized: "Sign in with Apple didn't work. Try again."); return }
            await run {
                let session = try await AuthService.client?.signInWithIdToken(credentials: .init(provider: .apple, idToken: token, nonce: nonce))
                // For deleting the account one day (App Store 5.1.1(v)). Nobody waits for it: if it fails, deleting still
                // works, and AnyLink only stays listed in their Apple Account.
                if let code = credential?.authorizationCode.flatMap({ String(data: $0, encoding: .utf8) }) {
                    Task { try? await AppEnvironment.server.keepAppleGrant(code) }
                }
                return session
            }
        }
    }

    private func google() async {
        guard !mock else { return onSignedIn() }
        await run { try await AuthService.client?.signInWithOAuth(provider: .google) }
    }

    private func run(_ signIn: () async throws -> Session?) async {
        busy = true
        error = nil
        defer { busy = false }
        do {
            _ = try await signIn()
            onSignedIn()
        } catch let e as ASWebAuthenticationSessionError where e.code == .canceledLogin {
            // Closed the browser sheet: nothing to say.
        } catch {
            self.error = String(localized: "Couldn't sign in. Check your connection and try again.")
        }
    }
}

/// Email and password. Mail only goes out to confirm a new account or reset a forgotten password; the reset
/// link comes back to `anylink://auth-callback/recovery`, and RootView then asks for the new password.
private struct EmailSignIn: View {
    enum Mode { case signIn, signUp, forgot }

    let onSignedIn: () -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var mode = Mode.signIn
    @State private var email = ""
    @State private var password = ""
    @State private var busy = false
    @State private var notice: String?
    @AppStorage(AuthService.linkErrorKey) private var linkError = ""
    @State private var error: String?

    private var address: String { email.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var canSubmit: Bool {
        guard !busy, address.contains("@"), address.contains(".") else { return false }
        switch mode {
        case .signIn: return !password.isEmpty
        case .signUp: return password.count >= 8
        case .forgot: return true
        }
    }

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 14) {
                ALField("you@example.com", text: $email)
                    .keyboardType(.emailAddress)
                    .textContentType(.username)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                if mode != .forgot {
                    ALField(mode == .signUp ? String(localized: "Password (8+ characters)") : String(localized: "Password"), text: $password, isSecure: true)
                        .textContentType(mode == .signUp ? .newPassword : .password)
                }
                Button(mode == .signIn ? "Sign in" : mode == .signUp ? "Create account" : "Send reset link") {
                    Task { await submit() }
                }
                .buttonStyle(.alPrimary)
                .disabled(!canSubmit)
                HStack {
                    if mode == .signIn {
                        Button("New here? Create an account") { switchTo(.signUp) }
                        Spacer()
                        Button("Forgot password?") { switchTo(.forgot) }
                    } else {
                        Button(mode == .signUp ? "Have an account? Sign in" : "Back to sign in") { switchTo(.signIn) }
                    }
                }
                .font(.footnote.weight(.semibold))
                .foregroundStyle(AL.ink.opacity(AL.Ink.a60))
                if let notice { Text(notice).font(.footnote).foregroundStyle(AL.ink) }
                if let error = error ?? (linkError.isEmpty ? nil : linkError) { Text(error).font(.footnote).foregroundStyle(AL.signal) }
                Spacer()
            }
            .padding(20)
            .navigationTitle(mode == .signUp ? "Create account" : mode == .forgot ? "Reset password" : "Sign in with email")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } } }
        }
        .presentationDetents([.medium, .large])
    }

    private func switchTo(_ next: Mode) {
        mode = next
        error = nil
        notice = nil
    }

    private func submit() async {
        guard let client = AuthService.client else { dismiss(); return onSignedIn() }
        busy = true
        error = nil
        notice = nil
        linkError = ""
        defer { busy = false }
        do {
            switch mode {
            case .signIn:
                _ = try await client.signIn(email: address, password: password)
                dismiss()
                onSignedIn()
            case .signUp:
                if case .session = try await client.signUp(email: address, password: password, redirectTo: AuthService.redirect) {
                    dismiss()
                    onSignedIn()
                } else {
                    // Confirm email is on: the account waits for the link.
                    mode = .signIn
                    notice = String(localized: "Check \(address) for a link to confirm your account, then sign in.")
                }
            case .forgot:
                try await client.resetPasswordForEmail(address, redirectTo: AuthService.recoveryRedirect)
                // Same answer whether or not the address has an account.
                notice = String(localized: "If \(address) has an account, a link to reset the password is on its way. Open it on this iPhone.")
            }
        } catch {
            self.error = Self.message(for: error)
        }
    }

    static func message(for error: Error) -> String {
        guard let e = error as? AuthError else { return String(localized: "Couldn't reach AnyLink. Check your connection and try again.") }
        switch e.errorCode {
        case .invalidCredentials: return String(localized: "That email and password don't match.")
        case .emailNotConfirmed: return String(localized: "Confirm your email first — the link is in your inbox.")
        case .userAlreadyExists, .emailExists: return String(localized: "There's already an account with this email. Sign in instead.")
        case .weakPassword: return String(localized: "Choose a longer password (8+ characters).")
        case .overEmailSendRateLimit: return String(localized: "Too many emails right now. Wait a few minutes, then try again.")
        default: return e.message
        }
    }
}

/// After a reset link: they're signed in, and only the new password is left.
struct NewPasswordSheet: View {
    @Environment(\.dismiss) private var dismiss
    @State private var password = ""
    @State private var busy = false
    @State private var error: String?

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 14) {
                ALField(String(localized: "New password (8+ characters)"), text: $password, isSecure: true)
                    .textContentType(.newPassword)
                Button("Save") { Task { await save() } }
                    .buttonStyle(.alPrimary)
                    .disabled(busy || password.count < 8)
                if let error { Text(error).font(.footnote).foregroundStyle(AL.signal) }
                Spacer()
            }
            .padding(20)
            .navigationTitle("Choose a new password")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Later") { dismiss() } } }
        }
        .presentationDetents([.medium])
    }

    private func save() async {
        busy = true
        defer { busy = false }
        do {
            _ = try await AuthService.client?.update(user: UserAttributes(password: password))
            dismiss()
        } catch {
            self.error = EmailSignIn.message(for: error)
        }
    }
}

#Preview("Welcome") { WelcomeView(onSignedIn: {}, onClose: {}) }
#Preview("Welcome — Dark") { WelcomeView(onSignedIn: {}, onClose: {}).preferredColorScheme(.dark) }
