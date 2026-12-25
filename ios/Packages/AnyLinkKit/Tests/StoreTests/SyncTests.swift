import Testing
import Foundation
import Models
import Networking
import Persistence
import Fixtures
import QueryLanguage
@testable import Store

/// Programmable HTTP for LiveAPI: `nil` from the handler means "no network".
final class APIStub: URLProtocol, @unchecked Sendable {
    nonisolated(unsafe) static var handler: (URLRequest, Data) -> (Int, String)? = { _, _ in (200, "null") }
    nonisolated(unsafe) static var log: [(path: String, body: String)] = []

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        var body = request.httpBody ?? Data()
        if body.isEmpty, let stream = request.httpBodyStream {
            stream.open()
            var buf = [UInt8](repeating: 0, count: 4096)
            while stream.hasBytesAvailable { let n = stream.read(&buf, maxLength: buf.count); if n <= 0 { break }; body.append(buf, count: n) }
            stream.close()
        }
        Self.log.append((request.url?.path() ?? "", String(decoding: body, as: UTF8.self)))
        guard let (code, text) = Self.handler(request, body) else {
            client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
            return
        }
        client?.urlProtocol(self, didReceive: HTTPURLResponse(url: request.url!, statusCode: code, httpVersion: nil, headerFields: nil)!, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data(text.utf8))
        client?.urlProtocolDidFinishLoading(self)
    }

    static func api() -> LiveAPI {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [APIStub.self]
        return LiveAPI(base: URL(string: "https://anylink.test")!, session: URLSession(configuration: config)) { "secret" }
    }

    static func reset(_ h: @escaping (URLRequest, Data) -> (Int, String)? = { _, _ in (200, "null") }) {
        handler = h
        log = []
    }
}

extension Data {
    /// A real GIF (1×1), with bytes after its end to make it `count` long.
    static func gif(_ count: Int = 43) -> Data {
        let one: [UInt8] = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0x80, 0, 0, 0, 0, 0, 0xff, 0xff, 0xff,
                            0x21, 0xf9, 4, 0, 0, 0, 0, 0, 0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 1, 0, 0x3b]
        return Data(one) + Data(count: count - one.count)
    }
}

@MainActor
@Suite(.serialized) struct SyncTests {
    func store(cache: LocalCache? = nil) -> LibraryStore {
        let s = LibraryStore(api: APIStub.api(), snapshot: Fixtures.library, cache: cache)
        s.retryBase = .milliseconds(1)
        return s
    }

    @Test func offlinePinSurvivesRelaunchAndSyncs() async throws {
        let cache = try LocalCache(inMemory: true)
        APIStub.reset { _, _ in nil }
        let s = store(cache: cache)
        s.setPinned("iph", true)
        await s.settle()
        cache.save(s.snapshot)
        let relaunched = LibraryStore(api: APIStub.api(), cache: cache)
        #expect(relaunched.link("iph")?.pinned == true)
        #expect(relaunched.outbox.map(\.op) == [.pin("iph", true)])
        APIStub.reset { _, _ in (200, #"{"ok":true}"#) }
        relaunched.drainOutbox()
        await relaunched.settle()
        #expect(relaunched.outbox.isEmpty)
        #expect(APIStub.log.first?.path == "/api/v1/actions/setPinned")
        #expect(APIStub.log.first?.body == #"["iph",true]"#)
    }

    @Test func rejectedPinRollsBackWithoutLosingOtherEdits() async {
        APIStub.reset { _, _ in (200, #"{"ok":false}"#) }
        let s = store()
        s.setPinned("iph", true)
        s.setNote("iph", "keep this")
        await s.settle()
        #expect(s.link("iph")?.pinned != true)
        #expect(s.link("iph")?.note == "keep this")
        #expect(s.toasts.current?.message == "You can pin up to 2 links. Unpin one first.")
    }

    @Test func offlinePinRejectedAtCapacityLeavesNoPhantomPin() async {
        APIStub.reset { _, _ in nil }
        let s = store()
        s.setPinned("iph", true)
        await s.settle()
        APIStub.reset { _, _ in (200, #"{"ok":false}"#) }
        s.drainOutbox()
        await s.settle()
        #expect(s.outbox.isEmpty)
        #expect(s.link("iph")?.pinned == false)
        #expect(APIStub.log.count == 1)
        #expect(s.toasts.current?.message == "You can pin up to 2 links. Unpin one first.")
    }

    @Test func offlineIntentQueuesThenRetrySucceeds() async {
        APIStub.reset { _, _ in nil }                       // no network
        let s = store()
        s.setFavorite("iph", true)
        await s.settle()
        #expect(s.link("iph")?.favorite == true)           // optimistic change kept
        #expect(s.outbox.map(\.op) == [.patch("iph", note: nil, favorite: true)])
        #expect(s.syncState == .offline)
        #expect(s.toasts.current?.message == "You're offline. Changes are saved and will sync when you're back.")

        APIStub.reset()                                      // back online
        s.drainOutbox()
        await s.settle()
        #expect(s.outbox.isEmpty)
        #expect(s.syncState == .idle)
        #expect(APIStub.log.map(\.path) == ["/api/v1/actions/setFavorite"])
        #expect(APIStub.log.first?.body == #"["iph",true]"#)
        #expect(s.link("iph")?.favorite == true)
    }

    @Test func queuedOpsKeepTheirOrder() async {
        APIStub.reset { _, _ in nil }
        let s = store()
        s.trash(["nasa"])
        s.restore(["nasa"], announce: false)
        s.move(["iph"], to: "home")
        await s.settle()
        #expect(s.outbox.count == 3)
        APIStub.reset()
        s.drainOutbox()
        await s.settle()
        #expect(APIStub.log.map(\.path) == ["/api/v1/actions/deleteLinks", "/api/v1/actions/restoreLinks", "/api/v1/actions/moveLinks"])
    }

    @Test func serverErrorsRetryWithBackoffThenGiveUp() async {
        var calls = 0
        APIStub.reset { _, _ in nil }
        let s = store()
        s.tag(["iph"], "later")
        await s.settle()
        APIStub.reset { _, _ in calls += 1; return calls < 3 ? (503, #"{"error":"busy"}"#) : (200, "null") }
        s.drainOutbox()
        await s.settle()
        #expect(s.outbox.isEmpty)
        #expect(calls == 3)

        APIStub.reset { _, _ in nil }
        s.tag(["iph"], "again")
        await s.settle()
        APIStub.reset { _, _ in (500, #"{"error":"no"}"#) }
        s.drainOutbox()
        await s.settle()
        #expect(s.outbox.isEmpty)                           // dropped after 5 attempts
        #expect(APIStub.log.count == 5)
        #expect(s.toasts.current?.message == "That didn't go through. Try again.")
    }

    @Test func unauthorizedSignsOut() async {
        APIStub.reset { _, _ in (401, #"{"error":"Unauthorized"}"#) }
        let s = store()
        var signedOut = false
        s.onUnauthorized = { signedOut = true }
        await s.refresh()
        #expect(signedOut)
        signedOut = false
        s.setFavorite("iph", true)
        await s.settle()
        #expect(signedOut)
        #expect(s.link("iph")?.favorite == false)           // rolled back
    }

    @Test func proRefusalRollsBackWithAToastAndKeepsYouSignedIn() async {
        APIStub.reset { _, _ in (200, #"{"ok":false,"reason":"pro"}"#) }
        let s = store()
        var signedOut = false
        s.onUnauthorized = { signedOut = true }
        s.setPriceAlert("iph", threshold: 1)
        await s.settle()
        #expect(s.link("iph")?.product?.alertThreshold == 50000)
        #expect(s.toasts.current?.message == "That's a Pro feature.")
        #expect(await s.setShared("rust", true) == false)
        #expect(s.collection("rust")?.shareToken == nil)
        #expect(!signedOut)
    }

    @Test func proRefusalOpensThePaywallInsteadOfAToast() async {
        APIStub.reset { _, _ in (200, #"{"ok":false,"reason":"pro"}"#) }
        let s = store()
        var paywalls = 0
        s.onProRequired = { paywalls += 1 }
        s.setPriceAlert("iph", threshold: 1)
        await s.settle()
        #expect(s.link("iph")?.product?.alertThreshold == 50000)
        #expect(await s.setShared("rust", true) == false)
        #expect(paywalls == 2)
        #expect(s.toasts.current == nil)

        // Queued while offline, refused once back: the paywall again, and the call is dropped.
        APIStub.reset { _, _ in nil }
        s.setPriceAlert("iph", threshold: 2)
        await s.settle()
        s.toasts.dismiss()
        APIStub.reset { _, _ in (200, #"{"ok":false,"reason":"pro"}"#) }
        s.drainOutbox()
        await s.settle()
        #expect(paywalls == 3)
        #expect(s.outbox.isEmpty)
        #expect(s.toasts.current == nil)
    }

    /// Pro ends while the app is open: what the server refuses waits beside the share extension's saves, its card still on
    /// screen, and lands in the library this iPhone gets back (S20), once.
    @Test func savesRefusedWhenProEndsLandInTheLocalLibrary() async throws {
        APIStub.reset { _, _ in (200, #"{"ok":false,"reason":"pro"}"#) }
        let cache = try LocalCache(inMemory: true)
        let s = store()
        s.shared = cache
        var refusals = 0
        s.onProRequired = { refusals += 1 }
        let link = await s.save(LinkDraft(url: "https://example.com/a", title: "A", tags: ["later"], note: "read it"))
        let note = await s.saveNote("Call the plumber")
        #expect(link.flatMap { s.link($0.id) } != nil && note.flatMap { s.link($0.id) } != nil)
        #expect(refusals == 2)
        #expect(s.toasts.current == nil)

        // Coming back to the app drains them here first: refused again, and still there once.
        await s.drainPendingSaves(from: cache)
        #expect(cache.pendingSaves().count == 2)

        let local = LibraryStore(api: LocalAPI(store: try LocalStore(), crawler: nil))
        await local.drainPendingSaves(from: cache)
        #expect(cache.pendingSaves().isEmpty)
        #expect(local.live.map(\.title).sorted() == ["A", "Call the plumber"])
        let saved = local.live.first { $0.title == "A" }
        #expect(saved?.url == "https://example.com/a" && saved?.tags == ["later"] && saved?.note == "read it")
    }

    /// The same for an image, whose request is built apart from the others'. Its file waits with it.
    @Test func anImageRefusedWhenProEndsKeepsItsFile() async throws {
        APIStub.reset { _, _ in (200, #"{"ok":false,"reason":"pro"}"#) }
        let cache = try LocalCache(inMemory: true)
        let s = store()
        s.shared = cache
        s.onProRequired = {}
        #expect(await s.saveImage(.gif(), caption: "Cat") != nil)
        await s.drainPendingSaves(from: cache)
        #expect(cache.pendingSaves().map(\.title) == ["Cat"])

        let local = LibraryStore(api: LocalAPI(store: try LocalStore(), crawler: nil))
        await local.drainPendingSaves(from: cache)
        #expect(cache.pendingSaves().isEmpty)
        let card = try #require(local.live.first)
        #expect(card.title == "Cat" && local.live.count == 1)
        #expect(LocalImages.existing(for: card.id).flatMap { try? Data(contentsOf: $0) } == .gif())
        LocalImages.remove(card.id)
    }

    @Test func purchasesGoToTheBillingEndpointAndRefusalsDontSignOut() async throws {
        APIStub.reset { _, _ in (200, #"{"ok":true}"#) }
        try await APIStub.api().verifyPurchase("header.payload.signature")
        #expect(APIStub.log.map(\.path) == ["/api/v1/billing/apple"])
        #expect(APIStub.log.first?.body == #"{"jws":"header.payload.signature"}"#)
        APIStub.reset { _, _ in (409, #"{"ok":false,"reason":"account"}"#) }
        await #expect(throws: AppError.server(409)) { try await APIStub.api().verifyPurchase("x") }
    }

    @Test func queuedProRefusalIsDroppedNotRetried() async {
        APIStub.reset { _, _ in nil }
        let s = store()
        s.setPriceAlert("iph", threshold: 1)
        await s.settle()
        APIStub.reset { _, _ in (200, #"{"ok":false,"reason":"pro"}"#) }
        s.drainOutbox()
        await s.settle()
        #expect(s.outbox.isEmpty)
        #expect(APIStub.log.count == 1)
        #expect(s.toasts.current?.message == "That's a Pro feature.")
    }

    @Test func outboxSurvivesRelaunch() async throws {
        let cache = try LocalCache(inMemory: true)
        APIStub.reset { _, _ in nil }
        let s1 = store(cache: cache)
        s1.archive(["nasa"])
        await s1.settle()
        let s2 = store(cache: cache)
        #expect(s2.outbox.map(\.op) == [.archive(["nasa"])])
    }

    @Test func coldLaunchShowsCacheBeforeNetwork() async throws {
        let cache = try LocalCache(inMemory: true)
        cache.save(Fixtures.library)
        APIStub.reset { _, _ in nil }
        let s = LibraryStore(api: APIStub.api(), cache: cache)   // no snapshot passed in
        #expect(s.live.count == 18)                          // before any network call
        #expect(APIStub.log.isEmpty)
    }

    @Test func refreshKeepsLocalWhilePending() async {
        APIStub.reset { _, _ in nil }
        let s = store()
        s.setNote("iph", "mine")
        await s.settle()
        await s.refresh()                                    // still offline: nothing replaced
        #expect(s.link("iph")?.note == "mine")
        #expect(s.syncState == .offline)
    }

    @Test func liveLibraryDecodes() async throws {
        let json = String(decoding: try JSONEncoder().encode(Fixtures.library), as: UTF8.self)
        APIStub.reset { req, _ in req.url?.path() == "/api/v1/library" ? (200, json) : (404, "{}") }
        let s = LibraryStore(api: APIStub.api())
        await s.refresh()
        #expect(s.live.count == 18)
        #expect(s.lastSynced != nil)
    }

    @Test func planComesWithTheLibraryAndSurvivesRelaunch() async throws {
        let cache = try LocalCache(inMemory: true)
        var free = Fixtures.library
        free.plan = "free"
        let json = String(decoding: try JSONEncoder().encode(free), as: UTF8.self)
        APIStub.reset { _, _ in (200, json) }
        let s = store(cache: cache)
        #expect(s.isPro)
        await s.refresh()
        #expect(!s.isPro)
        cache.save(s.snapshot)
        #expect(LibraryStore(api: APIStub.api(), cache: cache).plan == "free")
    }

    @Test func createLinkSendsBackendShape() async throws {
        let saved = String(decoding: try JSONEncoder().encode(Fixtures.links[0]), as: UTF8.self)
        APIStub.reset { _, _ in (200, saved) }
        _ = try await APIStub.api().createLink(LinkDraft(url: "https://www.example.com/a", title: "A", collectionId: "reading", tags: ["x"]))
        let body = APIStub.log.last?.body ?? ""
        #expect(APIStub.log.last?.path == "/api/v1/actions/createLink")
        for key in [#""url":"https:\/\/www.example.com\/a""#, #""domain":"example.com""#, #""collectionId":"reading""#, #""contentType":"article""#, ##""tint":"#9AA3AD""##] {
            #expect(body.contains(key), "missing \(key) in \(body)")
        }
    }

    /// A GIF too big for one request saves all the same: a still goes up, and the one that moves stays on this device.
    @Test func aGIFTooBigToSendStillSaves() async throws {
        let card = LibraryRules.image(caption: "Cat", collectionId: "unsorted")
        let answer = String(decoding: try JSONEncoder().encode(card), as: UTF8.self)
        // The host in front of the server turns a bigger request away.
        APIStub.reset { _, body in body.count > 4_500_000 ? (413, "") : (200, answer) }
        defer { LocalImages.remove(card.id) }
        func sent() throws -> Data? {
            Data(base64Encoded: try JSONDecoder().decode([String].self, from: Data((APIStub.log.last?.body ?? "").utf8))[0])
        }

        let fits = Data.gif(3_300_000), long = Data.gif(3_400_000)
        _ = try await APIStub.api().createImage(fits, collectionId: nil, caption: nil, text: nil)
        #expect(try sent() == fits, "one that fits keeps moving on the web too")
        #expect(await store().saveImage(long)?.id == card.id)
        #expect(try sent()?.starts(with: [0xFF, 0xD8]) == true, "a JPEG")
        #expect(LocalImages.existing(for: card.id).flatMap { try? Data(contentsOf: $0) } == long)
    }
}

@MainActor
@Suite struct ShareSessionTests {
    let url = URL(string: "https://www.theverge.com/2026/10/story")!

    @Test func savesImmediatelyWhenLive() async throws {
        let api = MockAPI.fixtures(latency: false)
        let cache = try LocalCache(inMemory: true)
        cache.saveRecentCollections([LinkCollection(id: "reading", name: "Reading", color: "#7C8CFF")])
        let s = ShareSession(api: api, cache: cache)
        let start = ContinuousClock.now
        await s.start(url: url, title: "A story")
        #expect(ContinuousClock.now - start < .seconds(1))
        #expect(s.mode == .saved)
        #expect(s.headline == "Saved to Unsorted")
        await s.move(to: s.recent[0])
        #expect(s.headline == "Saved to Reading")
        await s.finish(note: "for later")
        let server = try await api.library(since: nil).links.first { $0.id == s.saved?.id }
        #expect(server?.collectionId == "reading")
        #expect(server?.note == "for later")
    }

    @Test func pendingWithoutBackendThenAppDrains() async throws {
        let cache = try LocalCache(inMemory: true)
        let s = ShareSession(api: nil, cache: cache)
        await s.start(url: url, title: "A story")
        #expect(s.mode == .pending)
        await s.move(to: LinkCollection(id: "ios", name: "iOS design", color: "#7C8CFF"))
        await s.finish(note: "tab bars")
        #expect(cache.pendingSaves().count == 1)

        let store = LibraryStore(api: MockAPI.fixtures(latency: false), snapshot: Fixtures.library)
        await store.drainPendingSaves(from: cache)
        #expect(cache.pendingSaves().isEmpty)
        let added = store.live.first!
        #expect(added.url == url.absoluteString && added.collectionId == "ios" && added.note == "tab bars")
    }

    /// Shared signed out, then offline: a GIF waits for the app in a `.gif`, and still moves once it's in the library.
    @Test func aSharedGIFArrivesAndStillMoves() async throws {
        let cache = try LocalCache(inMemory: true)
        let offline = MockAPI.fixtures(latency: false)
        await offline.failNext(.offline)
        for api in [nil, offline] {
            let s = ShareSession(api: api, cache: cache)
            await s.start(.image(.gif()))
            #expect(s.mode == .pending && s.kind == .image)
        }

        let store = LibraryStore(api: MockAPI.fixtures(latency: false), snapshot: Fixtures.library)
        let before = store.live.count
        await store.drainPendingSaves(from: cache)
        #expect(cache.pendingSaves().isEmpty)
        let arrived = store.live.prefix(store.live.count - before)
        #expect(arrived.count == 2)
        for card in arrived {
            #expect(LocalImages.existing(for: card.id).flatMap { try? Data(contentsOf: $0) } == .gif())
            LocalImages.remove(card.id)
        }
    }

    /// A card is on screen before its save returns; a change made then reaches the server under the real id.
    @Test func changesToACardStillSavingReachTheServer() async throws {
        let api = MockAPI.fixtures(latency: true)
        let store = LibraryStore(api: api, snapshot: Fixtures.library)
        async let saving = store.saveNote("Call the plumber")
        while !store.live.contains(where: { $0.id.hasPrefix("local-") }) { await Task.yield() }
        let temp = try #require(store.live.first { $0.id.hasPrefix("local-") })
        store.setFavorite(temp.id, true)
        let saved = try #require(await saving)
        await store.settle()
        #expect(store.link(saved.id)?.favorite == true)
        let server = try await api.library(since: nil).links.first { $0.id == saved.id }
        #expect(server?.favorite == true)
    }

    /// A page opened while its card was still saving is open under the temporary id. It keeps the card once it's saved,
    /// and what's done there changes the card on screen, not only the one on the server.
    @Test func aPageOpenedWhileItsCardSavesKeepsTheCard() async throws {
        let api = MockAPI.fixtures(latency: true)
        let store = LibraryStore(api: api, snapshot: Fixtures.library)
        async let saving = store.saveNote("Call the plumber")
        while !store.live.contains(where: { $0.id.hasPrefix("local-") }) { await Task.yield() }
        let open = try #require(store.live.first { $0.id.hasPrefix("local-") }).id
        let saved = try #require(await saving)
        #expect(saved.id != open && store.link(open)?.id == saved.id)

        store.setPinned(open, true)
        store.setNoteText(open, "Call the electrician")
        #expect(store.link(saved.id)?.pinned == true && store.link(saved.id)?.excerpt == "Call the electrician")
        store.trash([open])
        #expect(!store.live.contains { $0.id == saved.id })
        store.restore([open])
        #expect(store.live.contains { $0.id == saved.id })
        await store.settle()
        let server = try await api.library(since: nil).links.first { $0.id == saved.id }
        #expect(server?.excerpt == "Call the electrician")
    }

    /// Coming back to the app refreshes the library. A card that's still saving stays on screen, and only once.
    @Test func aRefreshKeepsACardThatsStillSaving() async throws {
        let store = LibraryStore(api: MockAPI.fixtures(latency: true), snapshot: Fixtures.library)
        async let saving = store.saveNote("Call the plumber")
        while !store.live.contains(where: { $0.id.hasPrefix("local-") }) { await Task.yield() }
        await store.refresh()
        #expect(store.live.filter { $0.excerpt == "Call the plumber" }.count == 1)
        _ = await saving
    }

    /// Launch and becoming active drain at the same moment; the share is still saved once.
    @Test func concurrentDrainsSaveOnce() async throws {
        let cache = try LocalCache(inMemory: true)
        await ShareSession(api: nil, cache: cache).start(url: url, title: "A story")
        let api = MockAPI.fixtures(latency: true)
        let store = LibraryStore(api: api, snapshot: Fixtures.library)
        async let a: Void = store.drainPendingSaves(from: cache)
        async let b: Void = store.drainPendingSaves(from: cache)
        _ = await (a, b)
        let saved = try await api.library(since: nil).links.filter { $0.url == url.absoluteString }
        #expect(saved.count == 1)
    }

    @Test func offlineFallsBackToPending() async throws {
        let api = MockAPI.fixtures(latency: false)
        await api.failNext(.offline)
        let cache = try LocalCache(inMemory: true)
        let s = ShareSession(api: api, cache: cache)
        await s.start(url: url, title: nil)
        #expect(s.mode == .pending)
        #expect(cache.pendingSaves().map(\.url) == [url.absoluteString])
    }

    /// No sign-in wall in the extension either: a local library's shares all wait for the app (S9).
    @Test func aLocalLibraryLeavesEveryShareForTheApp() async throws {
        let cache = try LocalCache(inMemory: true)
        let a = ShareSession(api: nil, cache: cache)
        await a.start(url: url, title: nil)
        #expect(a.mode == .pending && a.isLocal)
        #expect(a.headline == "Saved to Unsorted")
        #expect(cache.pendingSaves().map(\.url) == [url.absoluteString])
        let b = ShareSession(api: nil, cache: nil)
        await b.start(url: nil, title: nil)
        #expect(b.mode == .noLink)
    }

    @Test func recentCollectionsOrder() {
        let store = LibraryStore(api: MockAPI.fixtures(latency: false), snapshot: Fixtures.library)
        #expect(store.recentCollections.count == 4)
        #expect(!store.recentCollections.contains { $0.isInbox == true || $0.isSmart == true })
    }
}

import CoreSpotlight

@MainActor
@Suite struct NotesAndImagesTests {
    let store = LibraryStore(api: MockAPI.fixtures(latency: false), snapshot: Fixtures.library)

    @Test func noteSavesWithFirstLineTitleAndEditsRetitle() async throws {
        let saved = try #require(await store.saveNote("  Groceries\nmilk, see shop.example.com  "))
        #expect(saved.isNote && saved.title == "Groceries" && saved.url.isEmpty)
        #expect(store.live.first?.id == saved.id)
        store.setNoteText(saved.id, "Errands\npost office")
        #expect(store.link(saved.id)?.title == "Errands")
        await store.settle()
        #expect(store.outbox.isEmpty)
    }

    @Test func notesAreNotDuplicatesOfEachOther() async throws {
        await store.saveNote("one")
        await store.saveNote("two")
        #expect(store.links(matching: Query("is:duplicate")).allSatisfy { !$0.isNote })
        #expect(store.links(matching: Query("type:note")).count == 2)
    }

    @Test func unreadableImageIsRefusedWithoutACard() async {
        let before = store.live.count
        #expect(await store.saveImage(Data("not an image".utf8)) == nil)
        #expect(store.live.count == before)
        #expect(store.toasts.current?.message == "That image couldn't be read.")
    }

    @Test func pendingNoteDrainsIntoTheLibrary() async throws {
        let api = MockAPI.fixtures(latency: false)
        await api.failNext(.offline)
        let cache = try LocalCache(inMemory: true)
        let s = ShareSession(api: api, cache: cache)
        await s.start(.note("Call the plumber\nhttps://example.com/quote"))
        #expect(s.mode == .pending && s.kind == .note)
        await store.drainPendingSaves(from: cache)
        #expect(cache.pendingSaves().isEmpty)
        #expect(store.live.first?.title == "Call the plumber")
    }
}

@Suite struct SpotlightTests {
    @Test func itemCarriesTitleSummaryDomain() {
        let l = Fixtures.links.first { $0.id == "nasa" }!
        let item = Spotlight.item(for: l)
        #expect(item.uniqueIdentifier == "nasa")
        #expect(item.domainIdentifier == "links")
        #expect(item.attributeSet.title == l.title)
        #expect(item.attributeSet.contentDescription == l.excerpt)
        #expect(item.attributeSet.keywords?.contains("nasa.gov") == true)
    }

    @MainActor
    @Test func continuationOpensTheLink() {
        let activity = NSUserActivity(activityType: CSSearchableItemActionType)
        activity.userInfo = [CSSearchableItemActivityIdentifier: "nasa"]
        let r = Router()
        r.tab = .search
        if let id = Spotlight.linkID(from: activity) { r.handle(URL(string: "anylink://link/\(id)")!) }
        #expect(r.tab == .library && r.library == [.link("nasa")])
        #expect(Spotlight.linkID(from: NSUserActivity(activityType: "other")) == nil)
    }
}
