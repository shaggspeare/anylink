import AuthenticationServices
import UIKit

/// A fresh Sign in with Apple authorization code, asked for as the account is deleted: the server trades it for the
/// grant and ends that (App Store 5.1.1(v)), so no Apple token is ever stored.
@MainActor
final class AppleReauth: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private var waiting: CheckedContinuation<String?, any Error>?

    /// Throws `ASAuthorizationError.canceled` when they close Apple's sheet; nil when Apple sent no code.
    static func code() async throws -> String? {
        let reauth = AppleReauth()   // the controller holds its delegate weakly; this keeps it until Apple answers
        defer { withExtendedLifetime(reauth) {} }
        return try await reauth.ask()
    }

    private func ask() async throws -> String? {
        let controller = ASAuthorizationController(authorizationRequests: [ASAuthorizationAppleIDProvider().createRequest()])
        controller.delegate = self
        controller.presentationContextProvider = self
        return try await withCheckedThrowingContinuation {
            waiting = $0
            controller.performRequests()
        }
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        let code = (authorization.credential as? ASAuthorizationAppleIDCredential)?.authorizationCode
        waiting?.resume(returning: code.flatMap { String(data: $0, encoding: .utf8) })
        waiting = nil
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: any Error) {
        waiting?.resume(throwing: error)
        waiting = nil
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.compactMap(\.keyWindow).first ?? ASPresentationAnchor()
    }
}
