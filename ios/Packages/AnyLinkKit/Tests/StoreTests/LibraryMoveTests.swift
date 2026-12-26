import Testing
import Foundation
import Models
import Networking
import Persistence
import Fixtures
@testable import Store

/// Upgrade and lapse (CONTEXT.md): the local library goes up in resumable batches, the server library comes down as a
/// union, and neither loses nor doubles anything.
@MainActor
@Suite struct LibraryMoveTests {
    let local: LocalStore
    let defaults: UserDefaults

    init() throws {
        local = try LocalStore()
        defaults = try #require(UserDefaults(suiteName: "LibraryMoveTests.\(UUID().uuidString)"))
    }

    func link(_ id: String, url: String = "", type: ContentType = .article, in collection: String = "unsorted",
              second: Int = 0, tags: [String] = []) -> LinkItem {
        LinkItem(id: id, url: url, domain: URL(string: url)?.host() ?? "", title: id, excerpt: "", tint: "#000", stripe: "#FFF",
                 initial: "A", contentType: type, collectionId: collection, tags: tags, size: .M, status: .ready,
                 createdAt: Date(timeIntervalSince1970: 1_780_000_000 + Double(second)).formatted(.iso8601))
    }

    @Test func urlKeysMatchTheServers() {
        let same = [("https://www.example.com/a/", "http://example.com/a"),
                    ("https://Example.COM/a?utm_source=x&fbclid=y", "https://example.com/a"),
                    ("  https://example.com/a  ", "https://example.com/a"),
                    ("https://example.com/", "https://example.com")]
        for (a, b) in same { #expect(LibraryRules.urlKey(a) == LibraryRules.urlKey(b), "\(a) is \(b)") }
        let different = [("https://example.com/A", "https://example.com/a"),
                         ("https://example.com/a?id=1", "https://example.com/a?id=2"),
                         ("https://example.com/a#one", "https://example.com/a#two"),
                         ("https://example.com:8080/a", "https://example.com/a"),
                         ("https://m.example.com/a", "https://example.com/a")]
        for (a, b) in different { #expect(LibraryRules.urlKey(a) != LibraryRules.urlKey(b), "\(a) isn't \(b)") }
        #expect(LibraryRules.urlKey("https://www.example.com/a/?b=1#c") == "example.com/a?b=1#c", "the key urlKey makes on the server")
    }

    @Test func mergeIsTheServersRule() {
        var web = link("web", url: "https://e.com", second: 50, tags: ["x", "y"])
        web.note = "web"; web.favorite = true; web.openedAt = "2026-02-02T00:00:00Z"; web.highlights = [Highlight(id: "1", quote: "one")]
        var phone = link("phone", url: "https://e.com", second: 10, tags: ["y", "z"])
        phone.note = "phone"; phone.pinned = true; phone.highlights = [Highlight(id: "2", quote: "one"), Highlight(id: "3", quote: "two")]
        let m = LibraryRules.merge(web, phone)
        #expect(m.id == "web" && m.tags == ["x", "y", "z"] && m.highlights?.map(\.quote) == ["one", "two"])
        #expect(m.note == "web\n\nphone" && m.createdAt == phone.createdAt && m.pinned == true && m.favorite == true && m.openedAt == web.openedAt)
        #expect(LibraryRules.merge(m, phone) == m, "merging again changes nothing")
    }

    @Test func upgradeResumesWhereItStopped() async throws {
        local.save((0..<250).map { link("L\($0)", url: "https://example.com/\($0)", second: $0) })
        local.save(link("img", type: .image, second: 300), image: Data(repeating: 7, count: 1_000))
        local.save([LinkCollection(id: "c1", name: "Reading", color: "#FFF")])
        var sent: [[LinkItem.ID]] = []
        var calls = 0
        do {
            try await LibraryMove.upgrade(local, account: "a", defaults: defaults, send: { upload in
                calls += 1
                if calls == 2 { throw AppError.offline }
                sent.append(upload.links.map(\.item.id))
            })
            Issue.record("the second batch fails")
        } catch {
            #expect(error as? AppError == .offline)
        }
        #expect(sent.map(\.count) == [200])

        var done: [Int] = []
        try await LibraryMove.upgrade(local, account: "a", defaults: defaults, send: { upload in
            #expect(upload.collections.map(\.name) == ["Unsorted", "Reading"], "every collection, every batch")
            sent.append(upload.links.map(\.item.id))
            if let image = upload.links.first(where: { $0.item.isImage }) { #expect(image.image?.count == 1_000 && upload.links.count == 1) }
        }, progress: { n, total in
            done.append(n)
            #expect(total == 251)
        })
        #expect(sent.map(\.count) == [200, 50, 1], "the rest, then the image on its own")
        #expect(Set(sent.joined()).count == 251, "each record once")
        #expect(done == [200, 250, 251])
        #expect(local.links().count == 251, "the local store stays as it was")
    }

    /// The host in front of the server turns away a request over 4.5 MB, and a GIF that didn't fit stopped the move there
    /// for good. It goes up as a still now, and the one that moves stays here.
    @Test func aGIFTooBigToSendDoesntStopTheMove() async throws {
        let fits = Data.gif(3_300_000), long = Data.gif(3_400_000)
        local.save([link("before", type: .note), link("after", type: .note, second: 3)])
        local.save(link("fits", type: .image, second: 1), image: fits)
        local.save(link("long", type: .image, second: 2), image: long)
        var sent: [LibraryUpload.Link] = []
        let send: (LibraryUpload) async throws -> Void = { upload in
            // Off the main actor, like the real request.
            let size = try await Task.detached { try JSONEncoder().encode([upload]).count }.value
            if size > 4_500_000 { throw AppError.server(413) }
            sent += upload.links
        }
        let jpeg: [UInt8] = [0xFF, 0xD8]

        defaults.set(["before"], forKey: LibraryMove.progressKey("a"))   // stuck since an earlier build
        try await LibraryMove.upgrade(local, account: "a", defaults: defaults, send: send)
        #expect(sent.map(\.item.id) == ["fits", "long", "after"])
        #expect(sent.first?.image == fits, "one that fits keeps moving on the web too")
        #expect(sent.first { $0.item.id == "long" }?.image?.starts(with: jpeg) == true)
        #expect(local.image(for: "long") == long, "the local store stays as it was")

        // Every request carries every collection: beside 100 KB of them, the other GIF doesn't fit either.
        local.save([LinkCollection(id: "c", name: String(repeating: "c", count: 100_000), color: "#FFF")])
        sent = []
        try await LibraryMove.upgrade(local, account: "b", defaults: defaults, send: send)
        #expect(sent.count == 4)
        #expect(sent.first { $0.item.id == "fits" }?.image?.starts(with: jpeg) == true)
    }

    @Test func upgradingTwiceDoublesNothing() async throws {
        let server = MockAPI.fixtures(latency: false)
        let nasa = try #require(Fixtures.links.first { $0.id == "nasa" })
        var overlap = link("L1", url: nasa.url.replacingOccurrences(of: "https://", with: "http://") + "/", in: "c1", tags: ["space"])
        overlap.note = "from the phone"
        local.save([overlap, link("L2", url: "https://example.com/new", in: "c1"), link("N1", type: .note, second: 3)])
        local.save([LinkCollection(id: "c1", name: "reading", color: "#FFF")])
        let before = try await server.library(since: nil)
        let send: (LibraryUpload) async throws -> Void = { try await server.uploadLibrary($0) }

        try await LibraryMove.upgrade(local, account: "a", defaults: defaults, send: send)
        let once = try await server.library(since: nil)
        #expect(once.links.count == before.links.count + 2, "the new page and the note; the same page merged")
        let merged = try #require(once.links.first { $0.id == "nasa" })
        #expect(merged.tags.contains("space") && merged.note?.contains("from the phone") == true)
        #expect(once.collections.count == before.collections.count, "reading is Reading")
        #expect(once.links.first { $0.id == "L2" }.map { $0.collectionId == "reading" && $0.aiPending == true } == true)

        try await LibraryMove.upgrade(local, account: "a", defaults: defaults, send: { _ in Issue.record("nothing left to send") })
        // After a lapse everything goes up again, and the server matches all of it.
        defaults.removeObject(forKey: LibraryMove.progressKey("a"))
        try await LibraryMove.upgrade(local, account: "a", defaults: defaults, send: send)
        #expect(try await server.library(since: nil) == once)
    }

    @Test func lapseKeepsEverythingAndAddsTheServers() throws {
        var trashed = link("T1", url: "https://example.com/trashed")
        trashed.deleted = true
        local.save([link("L1", url: "https://example.com/a", in: "c1", tags: ["phone"]), link("L2", url: "https://example.com/only-here"),
                    link("N1", type: .note), trashed])
        local.save([LinkCollection(id: "c1", name: "Reading", color: "#FFF")])
        defaults.set(["L1", "L2"], forKey: LibraryMove.progressKey("a"))
        let mine = Set(local.links().map(\.id))

        // The server: L1 (same page) with its AI summary, the note uploaded as N1, and a link saved on the web.
        var s1 = link("s1", url: "https://www.example.com/a/", in: "srv-reading", tags: ["ai"])
        s1.excerpt = "A summary"
        var s2 = link("s2", type: .note)
        s2.clientId = "N1"
        s2.note = "added on the web"
        let server = LibrarySnapshot(links: [s1, s2, link("s3", url: "https://example.com/web-only", in: "srv-new")], trashed: [],
                                     collections: [LinkCollection(id: "srv-inbox", name: "Unsorted", color: "#000", isInbox: true),
                                                   LinkCollection(id: "srv-reading", name: "reading", color: "#000"),
                                                   LinkCollection(id: "srv-new", name: "From the web", color: "#000", shareToken: "tok")],
                                     plan: "free")
        LibraryMove.lapse(server, into: local, account: "a", defaults: defaults)

        let after = local.links()
        #expect(mine.isSubset(of: Set(after.map(\.id))), "nothing deleted")
        #expect(after.count == mine.count + 1, "only the web's own link is new")
        let l1 = try #require(after.first { $0.id == "L1" })
        #expect(l1.excerpt == "A summary" && Set(l1.tags) == ["ai", "phone"] && l1.collectionId == "c1")
        #expect(after.first { $0.id == "N1" }?.note == "added on the web")
        #expect(after.first { $0.id == "T1" }?.deleted == true)
        #expect(after.first { $0.id == "s3" }?.collectionId == "srv-new")
        #expect(local.collections().map(\.name) == ["Reading", "From the web"])
        #expect(local.collections().allSatisfy { $0.shareToken == nil }, "a local library shares nothing")
        #expect(defaults.stringArray(forKey: LibraryMove.progressKey("a")) == nil, "going Pro again sends everything")

        LibraryMove.lapse(server, into: local, account: "a", defaults: defaults)
        #expect(Set(local.links()) == Set(after), "a second lapse changes nothing")
    }

    /// App Store 5.1.1(v) on a local library (S18): the account and its server library go; this device's library stays.
    @Test func deletingTheAccountFromALocalLibraryKeepsIt() async throws {
        local.save([link("L1", url: "https://example.com/a")])
        let store = LibraryStore(api: LocalAPI(store: local, crawler: nil))
        await store.refresh()
        let server = MockAPI.fixtures(latency: false)
        #expect(await store.deleteAccount(on: server))
        #expect(try await server.library(since: nil).links.isEmpty, "the account's server library is gone")
        #expect(store.live.map(\.id) == ["L1"] && local.links().map(\.id) == ["L1"], "this device's library stays")
    }

    @Test func openingAPendingLinkOnProEnrichesItOnce() async throws {
        var pending = link("p", url: "https://example.com/p")
        pending.aiPending = true
        let free = LibraryStore(api: MockAPI(links: [pending], trashed: [], collections: [], latency: false),
                                snapshot: LibrarySnapshot(links: [pending], trashed: [], collections: [], plan: "free"))
        await free.enrichIfPending("p")
        #expect(free.link("p")?.aiPending == true, "Free never asks")

        let pro = LibraryStore(api: MockAPI(links: [pending], trashed: [], collections: [], latency: false),
                               snapshot: LibrarySnapshot(links: [pending], trashed: [], collections: [], plan: "pro"))
        await pro.enrichIfPending("p")
        #expect(pro.link("p")?.aiPending == true, "nothing goes to AI before they answer")
        await pro.setAIConsent(true)
        await pro.enrichIfPending("p")
        #expect(pro.link("p")?.aiPending == false)
    }
}
