import Testing
import Foundation
import StoreKit
import StoreKitTest
import Auth
import Models
@testable import AnyLink

/// Stands in for the server: records each transaction ProStore posts, or refuses them.
@MainActor final class Spy {
    var posted: [String] = []
    var refusal: (any Error)?
    var confirmations = 0

    /// Takes a moment, as a real server does. On the iOS 27.2 simulator StoreKit loses a `finish()` called in the same
    /// instant `purchase()` returns, and the purchase stays in `Transaction.unfinished`; 5 ms later it works.
    func post(_ jws: String) async throws {
        try await Task.sleep(for: .milliseconds(50))
        if let refusal { throw refusal }
        posted.append(jws)
    }
}

/// Whether StoreKitTest works here. On the iOS 26.3–26.5 simulators, outside an Xcode debug session (`xcodebuild test`),
/// SKTestSession can't save its configuration (FB22237318: SKInternalErrorDomain 3), and StoreKit then falls through to
/// the real App Store. These tests must never talk to Apple, so they're skipped there; run them from Xcode instead.
/// The probe is a purchase made in the test environment itself (`.notEntitled` when it's broken), then cleared.
@MainActor
func storeKitTestWorks() async -> Bool {
    guard let url = Bundle(for: Spy.self).url(forResource: "AnyLink", withExtension: "storekit"),
          let session = try? SKTestSession(contentsOf: url) else { return false }
    session.disableDialogs = true
    defer { session.clearTransactions() }
    return (try? await session.buyProduct(identifier: ProStore.monthly)) != nil
}

/// ProStore against Xcode's local App Store with AnyLink.storekit's two products. Runs in the app on the simulator,
/// which the scheme starts with `-ui-testing`, so nothing reaches a server.
@MainActor
@Suite(.serialized, .timeLimit(.minutes(1)),
       .enabled("StoreKitTest is broken on this simulator (FB22237318); run from Xcode") { await storeKitTestWorks() })
struct ProStoreTests {
    let session: SKTestSession
    let account = UUID()

    init() throws {
        let url = try #require(Bundle(for: Spy.self).url(forResource: "AnyLink", withExtension: "storekit"))
        session = try SKTestSession(contentsOf: url)
        session.disableDialogs = true
        session.clearTransactions()
    }

    /// `sync` is skipped: the real `AppStore.sync()` asks for an Apple Account, which a test session can't answer.
    func store(_ spy: Spy, signedIn: Bool = true) -> ProStore {
        let account = signedIn ? account : nil
        return ProStore(account: { account }, post: { try await spy.post($0) }, confirmed: { spy.confirmations += 1 }, sync: {})
    }

    /// The claims in a transaction's JWS.
    func claims(_ jws: String) throws -> [String: Any] {
        var part = String(jws.split(separator: ".")[1]).replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while part.count % 4 != 0 { part += "=" }
        let data = try #require(Data(base64Encoded: part))
        return try #require(try JSONSerialization.jsonObject(with: data) as? [String: Any])
    }

    func waitUntil(_ condition: () -> Bool) async throws {
        for _ in 0..<100 where !condition() { try await Task.sleep(for: .milliseconds(100)) }
        #expect(condition())
    }

    /// StoreKit lists a purchase about half a second after it returns it.
    func waitUntilListed() async throws {
        for _ in 0..<100 {
            for await _ in Transaction.currentEntitlements { return }
            try await Task.sleep(for: .milliseconds(100))
        }
        Issue.record("the purchase was never listed")
    }

    @Test func loadsBothProductsYearlyFirst() async {
        let pro = store(Spy())
        await pro.load()
        #expect(pro.options.map(\.id) == ProStore.productIDs)
        #expect(pro.options.map(\.price) == ["$19.99", "$2.99"])
        #expect(!pro.loadFailed)
    }

    @Test(arguments: ProStore.productIDs)
    func eachPurchaseCarriesTheAccountReachesTheServerAndFinishes(_ id: String) async throws {
        let spy = Spy()
        let pro = store(spy)
        await pro.load()
        await pro.buy(id)
        #expect(pro.phase == .done)
        let sent = try claims(try #require(spy.posted.first))
        #expect(sent["productId"] as? String == id)
        #expect((sent["appAccountToken"] as? String)?.lowercased() == account.uuidString.lowercased())
        #expect(spy.confirmations == 1)
        for await _ in Transaction.unfinished { Issue.record("a purchase the server has was left unfinished") }
    }

    @Test func signedOutCantBuy() async {
        let spy = Spy()
        let pro = store(spy, signedIn: false)
        await pro.load()
        #expect(!pro.isSignedIn)
        await pro.buy(ProStore.monthly)
        #expect(pro.phase == .failed)
        #expect(spy.posted.isEmpty)
    }

    @Test func aRefusedPostStaysUnfinishedUntilRestoreDeliversIt() async throws {
        let spy = Spy()
        spy.refusal = AppError.offline
        let pro = store(spy)
        await pro.load()
        await pro.buy(ProStore.yearly)
        #expect(pro.phase == .unconfirmed)
        try await waitUntilListed()
        var unfinished = 0
        for await _ in Transaction.unfinished { unfinished += 1 }
        #expect(unfinished == 1)

        spy.refusal = nil
        await pro.restore()
        #expect(pro.phase == .done)
        #expect(spy.posted.count == 1)
    }

    @Test func restoreOnAFreshInstallPostsWhatWasBought() async throws {
        let first = store(Spy())
        await first.load()
        await first.buy(ProStore.yearly)
        #expect(first.phase == .done)
        try await waitUntilListed()

        // A fresh install: a ProStore that has posted nothing.
        let spy = Spy()
        let fresh = store(spy)
        await fresh.restore()
        #expect(fresh.phase == .done)
        #expect(try claims(try #require(spy.posted.first))["productId"] as? String == ProStore.yearly)
    }

    /// The server answers 409 when the purchase carries another AnyLink account's id.
    @Test func anotherAccountsPurchaseSaysSo() async throws {
        let first = store(Spy())
        await first.load()
        await first.buy(ProStore.yearly)
        try await waitUntilListed()

        let spy = Spy()
        spy.refusal = AppError.server(409)
        let other = store(spy)
        await other.restore()
        #expect(other.phase == .otherAccount)
        #expect(spy.confirmations == 0)
    }

    @Test func restoreWithNothingBoughtSaysSo() async {
        let spy = Spy()
        let pro = store(spy)
        await pro.restore()
        #expect(pro.phase == .nothingToRestore)
        #expect(spy.posted.isEmpty)
    }

    @Test func theLaunchListenerHandsOutsidePurchasesRenewalsAndRefundsToTheServer() async throws {
        let spy = Spy()
        let pro = store(spy)
        // On a fresh launch the listener needs a moment before it hears anything.
        try await Task.sleep(for: .milliseconds(500))
        // Bought outside the app: another device, or an approved Ask to Buy.
        let bought = try await session.buyProduct(identifier: ProStore.monthly, options: [.appAccountToken(account)])
        try await waitUntil { spy.posted.count == 1 }
        try session.forceRenewalOfSubscription(productIdentifier: ProStore.monthly)
        try await waitUntil { spy.posted.count == 2 }
        try session.refundTransaction(identifier: UInt(bought.id))
        try await waitUntil { spy.posted.count == 3 }
        #expect(try claims(spy.posted[2])["revocationDate"] != nil)
        withExtendedLifetime(pro) {}
    }
}

/// Deleting the app takes its settings along but not the keychain, so a reinstalled app starts signed out next to the old
/// session. The paywall has to ask for a sign-in then: without it, Pro went to that account and the library stayed free.
@MainActor
@Test(.enabled("needs a build with Supabase's keys") { AuthService.client != nil })
func aSessionLeftInTheKeychainIsNotASignIn() throws {
    let keychain = KeychainLocalStorage(service: "com.shaggspeare.anylink.auth", accessGroup: AppConfig.sharedKeychainGroup)
    let key = "supabase.auth.token"
    let defaults = UserDefaults.standard
    let before = (session: try? keychain.retrieve(key: key), signedIn: defaults.bool(forKey: "signedIn"))
    defer {
        try? keychain.remove(key: key)
        if let session = before.session { try? keychain.store(key: key, value: session) }
        defaults.set(before.signedIn, forKey: "signedIn")
    }
    let user = User(id: UUID(), appMetadata: [:], userMetadata: [:], aud: "authenticated", createdAt: .now, updatedAt: .now)
    let session = Session(accessToken: "test", tokenType: "bearer", expiresIn: 3600, expiresAt: Date.now.timeIntervalSince1970 + 3600,
                          refreshToken: "test", user: user)
    try keychain.store(key: key, value: JSONEncoder().encode(session))

    defaults.set(false, forKey: "signedIn")
    #expect(AuthService.client?.currentUser?.id == user.id)
    #expect(ProStore.signedInAccount == nil)
    defaults.set(true, forKey: "signedIn")
    #expect(ProStore.signedInAccount == user.id)
}
