import Testing
import Foundation
import Models
import Fixtures
import Networking
@testable import Store

@MainActor
@Suite struct FiveModelTests {
    static func link(_ id: String, _ createdAt: String = "2026-03-01T00:00:00.000Z", type: ContentType = .article,
                     url: String = "https://example.com", status: Int? = nil, archived: Bool? = nil, opened: String? = nil) -> LinkItem {
        LinkItem(id: id, url: url, domain: "example.com", title: id, excerpt: "", tint: "#FFFFFF", stripe: "#000000", initial: "E",
                 contentType: type, collectionId: "unsorted", tags: [], size: .M, status: .ready, createdAt: createdAt,
                 httpStatus: status, archived: archived, openedAt: opened)
    }

    static let unopened = (0..<12).map { link("\($0)-save", "2026-01-\(28 - $0)T00:00:00.000Z") }

    static func week(_ n: Double) -> [String] {
        let skipped = [link("opened", opened: "2026-02-02T00:00:00Z"), link("archived", archived: true),
                       link("note", type: .note, url: ""), link("dead", status: 404)]
        return FiveModel.pick(skipped + unopened, now: Date(timeIntervalSince1970: n * FiveModel.week)).map(\.id)
    }

    /// The web's organize.test.ts expects the same ids.
    @Test func twoNewestAndThreeThatChangeByTheWeek() {
        #expect(Self.week(2973) == ["0-save", "1-save", "10-save", "2-save", "5-save"])
        #expect(Self.week(2973.9) == Self.week(2973))
        #expect(Self.week(2974) != Self.week(2973))
        #expect(FiveModel.pick(Array(Self.unopened.prefix(3))).count == 3)
    }

    @Test func openingKeepsTheCardArchivingAndPassingMoveOn() async {
        let store = LibraryStore(api: MockAPI.fixtures(latency: false), snapshot: Fixtures.library)
        let model = FiveModel(store: store)
        #expect(model.total == 5 && model.position == 1)

        let first = model.current!
        store.markOpened(first.id)
        await store.settle()
        #expect(model.current?.id == first.id && model.current?.openedAt != nil && model.total == 5)
        #expect(!FiveModel.pick(store.live).contains { $0.id == first.id })

        model.pass(first)
        let second = model.current!
        #expect(second.id != first.id && model.position == 2)
        model.archive(second)
        #expect(!model.remaining.contains { $0.id == second.id })
        store.toasts.performUndo()
        #expect(model.current?.id == second.id)

        for l in model.remaining { model.pass(l) }
        #expect(model.isDone && model.progress == 1)
    }

    @Test func openedReachesTheServerOnce() async {
        let api = MockAPI.fixtures(latency: false)
        let store = LibraryStore(api: api, snapshot: Fixtures.library)
        let id = FiveModel.pick(store.live)[0].id
        store.markOpened(id)
        let first = store.link(id)?.openedAt
        store.markOpened(id)
        await store.refresh()
        #expect(first != nil && store.link(id)?.openedAt != nil)
    }
}
