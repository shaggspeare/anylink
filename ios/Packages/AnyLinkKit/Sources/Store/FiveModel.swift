import Foundation
import Observation
import Models

/// S21, Five saves: a few links nobody has opened yet, one at a time.
@MainActor @Observable
public final class FiveModel {
    public nonisolated static let size = 5
    nonisolated static let newest = 2
    public nonisolated static let week: TimeInterval = 7 * 24 * 60 * 60

    @ObservationIgnored let store: LibraryStore
    /// Picked when the screen opens: opening one doesn't pull a sixth in.
    private let initial: [LinkItem.ID]
    private var passed: Set<LinkItem.ID> = []

    public init(store: LibraryStore, now: Date = .now) {
        self.store = store
        initial = Self.pick(store.live, now: now).map(\.id)
    }

    /// Pages nobody has opened yet, the two newest and three older ones that change every week. Notes and images have
    /// nothing to open, and dead links nothing to read. Same rule as the web's `pickFive` (src/lib/organize.ts).
    public nonisolated static func pick(_ links: [LinkItem], now: Date = .now) -> [LinkItem] {
        let week = Int((now.timeIntervalSince1970 / Self.week).rounded(.down))
        let unopened = links
            .filter { $0.openedAt == nil && $0.archived != true && $0.deleted != true && !$0.url.isEmpty && !$0.isNote && !$0.isImage && !$0.isBroken }
            .sorted { $0.createdAt > $1.createdAt }
        let older = unopened.dropFirst(newest).map { (rank($0.id, week), $0) }.sorted { $0.0 < $1.0 }.map(\.1)
        return Array((unopened.prefix(newest) + older).prefix(size))
    }

    /// FNV-1a: the same few links, on the web and the iPhone, for a whole week.
    private nonisolated static func rank(_ id: LinkItem.ID, _ week: Int) -> UInt32 {
        "\(week):\(id)".utf8.reduce(0x811c9dc5) { ($0 ^ UInt32($1)) &* 0x01000193 }
    }

    public var remaining: [LinkItem] {
        initial.compactMap { store.link($0) }.filter { $0.deleted != true && $0.archived != true && !passed.contains($0.id) }
    }

    public var total: Int { initial.count }
    public var current: LinkItem? { remaining.first }
    public var isDone: Bool { remaining.isEmpty }
    /// "{i} of {total}", 1-based, capped at total.
    public var position: Int { min(total - remaining.count + 1, total) }
    public var progress: Double { total == 0 ? 1 : Double(total - remaining.count) / Double(total) }

    /// On to the next: read it, or later.
    public func pass(_ link: LinkItem) { passed.insert(link.id) }
    public func archive(_ link: LinkItem) { store.archive([link.id]) }
}
