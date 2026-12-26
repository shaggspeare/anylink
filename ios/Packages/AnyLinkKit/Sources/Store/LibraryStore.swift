import Foundation
import Observation
import Models
import QueryLanguage
import Networking
import Persistence

public enum SyncState: Equatable, Sendable { case idle, syncing, failed(AppError), offline }

/// Single source of truth for library data. Intents update local state synchronously, then sync in a Task;
/// on failure they roll back and show a toast.
@MainActor @Observable
public final class LibraryStore {
    public internal(set) var links: [LinkItem.ID: LinkItem] = [:] { didSet { cachedIndex = nil; scheduleSave() } }
    public private(set) var order: [LinkItem.ID] = []
    public private(set) var collections: [LinkCollection] = [] { didSet { scheduleSave() } }
    /// What they appear as on shared collections; nil until they pick one.
    public private(set) var displayName: String? { didSet { scheduleSave() } }
    /// Whether their saves may go to Anthropic; nil until they answer, which counts as no.
    public private(set) var aiConsent: Bool? { didSet { scheduleSave() } }
    /// "pro" or "free", from the server's last library. Nil reads as free.
    public private(set) var plan: String? { didSet { scheduleSave() } }
    /// Set by the app while Pro is parked: Pro's layouts and controls for everyone, a local library too. What needs an
    /// account still answers `.proRequired` there, and the app asks them to sign in.
    public var proForEveryone = false
    public var isPro: Bool { proForEveryone || plan == "pro" }
    /// Calls waiting for the network, oldest first. Persisted with the cache.
    public private(set) var outbox: [OutboxItem] = []
    /// Set by the app: a 401 signs the user out.
    @ObservationIgnored public var onUnauthorized: (@MainActor () -> Void)?
    /// Set by the app: a Pro refusal (`AppError.proRequired`) opens the paywall. Unset, it's a toast.
    @ObservationIgnored public var onProRequired: (@MainActor () -> Void)?
    /// Set by the app: where the share extension leaves its saves. One refused because Pro just ended waits there too.
    @ObservationIgnored public var shared: LocalCache?
    /// Set by the app: runs after each (debounced) library save, with or without a cache. Feeds the widgets.
    @ObservationIgnored public var onSave: (@MainActor () -> Void)?
    /// First retry delay for a failing outbox call; doubles each attempt, 5 attempts.
    @ObservationIgnored public var retryBase: Duration = .milliseconds(500)
    @ObservationIgnored let cache: LocalCache?
    @ObservationIgnored private var saveTask: Task<Void, Never>?
    /// Launch and becoming active both drain the share extension's saves; two at once would save each twice.
    @ObservationIgnored var drainingPendingSaves = false
    /// A card shows before its save returns, under a "local-…" id. Each save's server id (nil if it failed),
    /// so a change made to the card meanwhile reaches the server under the right id.
    @ObservationIgnored private var creating: [LinkItem.ID: Task<LinkItem.ID?, Never>] = [:]
    /// The same ids once the saves are done. A page or menu opened while its card saved still asks for the temporary one.
    @ObservationIgnored private var savedAs: [LinkItem.ID: LinkItem.ID] = [:]
    /// Links sent to `enrichLink` this launch.
    @ObservationIgnored private var enriching: Set<LinkItem.ID> = []
    public private(set) var syncState: SyncState = .idle
    public private(set) var lastSynced: Date?
    public var clipboardHasURL = false

    public let toasts: ToastCenter
    public let undo: UndoCenter
    public let signals: SignalLogger
    @ObservationIgnored public let api: any AnyLinkAPI
    /// `/api/crawl` client. Defaults to `api.crawl`; the app swaps in `LiveCrawler` when a backend is configured.
    @ObservationIgnored public let crawl: @Sendable (URL) async -> AsyncThrowingStream<CrawlEvent, Error>
    @ObservationIgnored private var inflight: [Task<Void, Never>] = []
    @ObservationIgnored private var tail: Task<Void, Never>?
    @ObservationIgnored private var cachedIndex: LibraryIndex?
    /// When links were trashed on this device (the API has no `deletedAt`).
    public private(set) var trashedAt: [LinkItem.ID: Date] = [:]

    public init(api: any AnyLinkAPI, toasts: ToastCenter = ToastCenter(), snapshot: LibrarySnapshot? = nil,
                crawl: (@Sendable (URL) async -> AsyncThrowingStream<CrawlEvent, Error>)? = nil,
                cache: LocalCache? = nil) {
        self.api = api
        self.cache = cache
        self.crawl = crawl ?? { await api.crawl($0) }
        self.toasts = toasts
        self.undo = UndoCenter(toasts: toasts)
        self.signals = SignalLogger(api: api)
        // Cold launch: the cached library shows before the network answers.
        if let s = snapshot ?? cache?.loadSnapshot() { apply(s) }
        outbox = cache?.loadOutbox().flatMap { try? JSONDecoder().decode([OutboxItem].self, from: $0) } ?? []
    }

    // MARK: - Derived

    public var index: LibraryIndex {
        if let cachedIndex { return cachedIndex }
        let i = LibraryIndex(links: Array(links.values))
        cachedIndex = i
        return i
    }

    public var inboxID: LinkCollection.ID { collections.first { $0.isInbox == true }?.id ?? "unsorted" }

    private var ordered: [LinkItem] { order.compactMap { links[$0] } }
    public var live: [LinkItem] { ordered.filter { $0.deleted != true && $0.archived != true } }
    public var trash: [LinkItem] { ordered.filter { $0.deleted == true } }

    public func link(_ id: LinkItem.ID) -> LinkItem? { links[savedAs[id] ?? id] }
    public func collection(_ id: LinkCollection.ID) -> LinkCollection? { collections.first { $0.id == id } }
    public func name(of id: LinkCollection.ID) -> String { collection(id)?.name ?? String(localized: "Unsorted") }

    public func links(matching query: Query) -> [LinkItem] {
        let idx = index
        return LibrarySort.newest.apply(ordered.filter { query.matches($0, in: idx) })
    }

    public func links(in id: LinkCollection.ID) -> [LinkItem] {
        if let c = collection(id), c.isSmart == true { return links(matching: Query(c.smartQuery ?? "")) }
        return LibrarySort.newest.apply(live.filter { $0.collectionId == id })
    }

    public func count(in id: LinkCollection.ID) -> Int { links(in: id).count }

    /// The collection whose links share the most tags with these, ties broken by domain overlap. Never the inbox or a filter.
    public func suggestedCollection(tags: [String], domain: String, excluding linkID: LinkItem.ID? = nil) -> LinkCollection? {
        let wanted = Set(tags.map { $0.lowercased() })
        var best: (score: (Int, Int), c: LinkCollection)?
        for c in collections where c.isInbox != true && c.isSmart != true {
            var shared = 0, sameSite = 0
            for l in live where l.collectionId == c.id && l.id != linkID {
                shared += l.tags.reduce(0) { $0 + (wanted.contains($1.lowercased()) ? 1 : 0) }
                if l.domain == domain { sameSite += 1 }
            }
            let score = (shared, sameSite)
            if score > (0, 0), score > (best?.score ?? (0, 0)) { best = (score, c) }
        }
        return best?.c
    }

    public func suggestedCollection(for link: LinkItem) -> LinkCollection? {
        suggestedCollection(tags: link.tags, domain: link.domain, excluding: link.id)
    }

    /// All tags in the live library, most used first.
    public var tagsByUse: [String] {
        var counts: [String: Int] = [:]
        for l in live { for t in l.tags { counts[t, default: 0] += 1 } }
        return counts.keys.sorted { (counts[$0]!, $1) > (counts[$1]!, $0) }
    }

    // MARK: - Sync plumbing

    public static func message(for error: Error) -> String {
        if (error as? AppError) == .pinLimit { return String(localized: "You can pin up to 2 links. Unpin one first.") }
        if (error as? AppError) == .proRequired { return String(localized: "That's a Pro feature.") }
        return (error as? AppError) == .offline
            ? String(localized: "You're offline. Changes are saved and will sync when you're back.")
            : String(localized: "That didn't go through. Try again.")
    }

    /// Where a failed call reaches the user: a Pro refusal opens the paywall (`onProRequired`), anything else is a
    /// toast. Report errors here, and a Pro refusal from any later call site opens the paywall too.
    public func report(_ error: Error) {
        if (error as? AppError) == .proRequired, let onProRequired { onProRequired() } else { toasts.show(Self.message(for: error)) }
    }

    /// Awaits every in-flight API call. Tests and pull-to-refresh use it.
    public func settle() async {
        while !inflight.isEmpty {
            let tasks = inflight
            inflight.removeAll()
            for t in tasks { await t.value }
        }
    }

    /// API calls run strictly in intent order, so an Undo can never overtake the change it reverts.
    private func enqueue(_ work: @escaping @MainActor () async -> Void) {
        let previous = tail
        let task = Task { @MainActor in
            await previous?.value
            await work()
        }
        tail = task
        inflight.append(task)
    }

    /// Runs `op` in order. Offline: the optimistic change stays and `op` waits in the outbox. A 401 signs out.
    /// Anything else rolls back with a toast. While the outbox has items, new ops queue behind them.
    private func sync(_ op: PendingOp, rollback: @escaping @MainActor () -> Void) {
        let api = api
        enqueue { [weak self] in
            guard let self, let op = await self.resolved(op) else { return }
            if !self.outbox.isEmpty {
                self.queue(op)
                await self.drain()
                return
            }
            do {
                try await op.run(api)
            } catch AppError.offline {
                self.queue(op)
            } catch AppError.unauthorized {
                rollback()
                self.onUnauthorized?()
            } catch {
                rollback()
                self.report(error)
            }
        }
    }

    private func queue(_ op: PendingOp) {
        outbox.append(OutboxItem(op: op, attempts: 0))
        persistOutbox()
        if syncState != .offline {
            syncState = .offline
            toasts.show(Self.message(for: AppError.offline))
        }
    }

    private func persistOutbox() {
        if let data = try? JSONEncoder().encode(outbox) { cache?.saveOutbox(data) }
    }

    /// Sends queued calls in order. The app calls it when the network comes back and when it becomes active.
    public func drainOutbox() {
        guard !outbox.isEmpty else { return }
        enqueue { [weak self] in await self?.drain() }
    }

    private func drain() async {
        while let item = outbox.first {
            guard let op = await resolved(item.op) else {
                outbox.removeFirst()   // its card never made it to the server
                persistOutbox()
                continue
            }
            do {
                try await op.run(api)
                outbox.removeFirst()
                persistOutbox()
            } catch AppError.offline {
                syncState = .offline
                return
            } catch AppError.unauthorized {
                onUnauthorized?()
                return
            } catch AppError.pinLimit {
                if case .pin(let id, true) = item.op,
                   !outbox.dropFirst().contains(where: { if case .pin(let other, _) = $0.op { return other == id }; return false }) {
                    links[id]?.pinned = false
                }
                outbox.removeFirst()
                persistOutbox()
                toasts.show(Self.message(for: AppError.pinLimit))
            } catch AppError.proRequired {
                // Asking again won't change the answer. The next refresh shows what the server kept.
                outbox.removeFirst()
                persistOutbox()
                report(AppError.proRequired)
            } catch {
                outbox[0].attempts += 1
                if outbox[0].attempts >= 5 {
                    outbox.removeFirst()
                    report(error)
                }
                persistOutbox()
                try? await Task.sleep(for: retryBase * (1 << min(item.attempts, 4)))
            }
        }
        if syncState == .offline { syncState = .idle }
    }

    private func scheduleSave() {
        guard cache != nil || onSave != nil else { return }
        saveTask?.cancel()
        saveTask = Task { [weak self] in
            try? await Task.sleep(for: .milliseconds(300))
            guard !Task.isCancelled, let self else { return }
            self.cache?.save(self.snapshot)
            self.onSave?()
        }
    }

    public var snapshot: LibrarySnapshot {
        LibrarySnapshot(links: ordered.filter { $0.deleted != true }, trashed: trash, collections: collections, displayName: displayName, plan: plan,
                        aiConsent: aiConsent)
    }

    @discardableResult
    private func change(_ ids: [LinkItem.ID], _ edit: (inout LinkItem) -> Void) -> [LinkItem] {
        let before = ids.compactMap { link($0) }
        for var l in before { edit(&l); links[l.id] = l }
        return before
    }

    private func put(_ before: [LinkItem]) { for l in before { links[l.id] = l } }

    /// `op` with temporary ids swapped for the server's, once those saves finish. Nil if nothing is left to act on.
    private func resolved(_ op: PendingOp) async -> PendingOp? {
        var ids: [LinkItem.ID: LinkItem.ID] = [:]
        for id in op.linkIDs where id.hasPrefix("local-") {
            ids[id] = await creating[id]?.value
        }
        return op.resolving { $0.hasPrefix("local-") ? ids[$0] : $0 }
    }

    // MARK: - Loading

    /// Signing out: nothing of this account stays on the device for the next one, queued calls included.
    public func reset() {
        apply(LibrarySnapshot(links: [], trashed: [], collections: []))
        outbox = []
        persistOutbox()
        lastSynced = nil
    }

    public func apply(_ snapshot: LibrarySnapshot) {
        var all: [LinkItem.ID: LinkItem] = [:]
        for l in snapshot.links { all[l.id] = l }
        for var l in snapshot.trashed { l.deleted = true; all[l.id] = l }
        links = all
        order = all.values.sorted { $0.createdAt > $1.createdAt }.map(\.id)
        collections = snapshot.collections
        displayName = snapshot.displayName
        plan = snapshot.plan
        aiConsent = snapshot.aiConsent
    }

    /// Full fetch, then merge: the server wins, except while local changes are still queued — then local stays.
    /// Calls already under way land first, so the fetch can't undo a change that's on screen.
    public func refresh() async {
        await settle()
        if !outbox.isEmpty {
            drainOutbox()
            await settle()
            if !outbox.isEmpty { syncState = .offline; return }
        }
        syncState = .syncing
        do {
            let snap = try await api.library(since: nil)
            guard outbox.isEmpty else { syncState = .offline; return }
            apply(snap)
            syncState = .idle
            lastSynced = .now
        } catch AppError.offline {
            syncState = .offline
        } catch AppError.unauthorized {
            syncState = .failed(.unauthorized)
            onUnauthorized?()
        } catch {
            syncState = .failed(error as? AppError ?? .unknown)
        }
    }

    #if DEBUG
    /// Previews only: show loading/offline states without a network round trip.
    public func previewSyncState(_ state: SyncState) { syncState = state }
    #endif

    // MARK: - Link intents

    /// Shows the link at once, then replaces it with the server's copy. `draining`: it's already a PendingSave.
    @discardableResult
    public func save(_ draft: LinkDraft, stillReading: Bool = false, draining: Bool = false) async -> LinkItem? {
        let cr = draft.crawl
        let host = URL(string: draft.url)?.host() ?? draft.url
        let temp = LinkItem(
            id: "local-\(UUID().uuidString)", url: draft.url, domain: cr?.domain ?? host,
            title: draft.title ?? cr?.title ?? host, excerpt: draft.excerpt ?? cr?.excerpt ?? "",
            articleText: cr?.articleText, heroImage: cr?.heroImage,
            tint: cr?.tint ?? "#9AA3AD", stripe: cr?.stripe ?? "#FFFFFF",
            initial: cr?.initial ?? String(host.prefix(1)).uppercased(),
            contentType: cr?.contentType ?? .article, readingTimeMinutes: cr?.readingTimeMinutes,
            collectionId: draft.collectionId ?? inboxID, tags: draft.tags, size: draft.size,
            status: cr == nil ? .crawling : .ready, createdAt: Date().formatted(.iso8601),
            source: "ios", note: draft.note, product: cr?.product, templateData: cr?.templateData
        )
        let pending = PendingSave(url: draft.url, title: draft.title, note: draft.note, collectionId: draft.collectionId, tags: draft.tags)
        return await insert(temp, stillReading: stillReading, pending: draining ? nil : pending) { try await self.api.createLink(draft) }
    }

    /// Shows `temp` at once, swaps in the server's copy, or takes it back out and says why. `pending` is the same save the
    /// way the share extension would leave it, nil when it did.
    private func insert(_ temp: LinkItem, stillReading: Bool = false, pending: PendingSave?,
                        create: @escaping @MainActor () async throws -> LinkItem) async -> LinkItem? {
        links[temp.id] = temp
        order.insert(temp.id, at: 0)
        let attempt = Task { @MainActor in try await create() }
        let id = Task { @MainActor in try? await attempt.value.id }
        creating[temp.id] = id
        inflight.append(Task { _ = await id.value })   // `refresh` waits for it: the server's list doesn't have this card yet
        do {
            var saved = try await attempt.value
            // Changes made to the card while it saved are queued for the server; keep them on screen too.
            if let edited = links.removeValue(forKey: temp.id), edited != temp {
                saved.collectionId = edited.collectionId; saved.tags = edited.tags; saved.size = edited.size
                saved.note = edited.note; saved.favorite = edited.favorite; saved.pinned = edited.pinned
                saved.archived = edited.archived; saved.deleted = edited.deleted; saved.highlights = edited.highlights; saved.openedAt = edited.openedAt
            }
            savedAs[temp.id] = saved.id
            links[saved.id] = saved
            // A refresh while it saved rebuilt the order without the temporary card, and maybe with the saved one.
            if let i = order.firstIndex(of: temp.id) { order[i] = saved.id } else if !order.contains(saved.id) { order.insert(saved.id, at: 0) }
            let name = name(of: saved.collectionId)
            undo.register(stillReading ? String(localized: "Saved to \(name) — still reading the page") : String(localized: "Saved to \(name)")) { [weak self] in self?.trash([saved.id]) }
            return saved
        } catch {
            if (error as? AppError) == .proRequired, let pending, let shared {
                // Pro ended a moment ago. The save waits for the library this iPhone gets back (S20), its card on screen.
                shared.upsertPendingSave(pending)
                report(error)
                return temp
            }
            links[temp.id] = nil
            order.removeAll { $0 == temp.id }
            report(error)
            return nil
        }
    }

    // MARK: - Notes and images

    @discardableResult
    public func saveNote(_ text: String, collectionId: LinkCollection.ID? = nil, draining: Bool = false) async -> LinkItem? {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return nil }
        let temp = LinkItem(
            id: "local-\(UUID().uuidString)", url: "", domain: "", title: noteTitle(text), excerpt: text,
            tint: "#D6F24B", stripe: "#17181B", initial: "✎", contentType: .note,
            collectionId: collectionId ?? inboxID, tags: [], size: .M, status: .ready,
            createdAt: Date().formatted(.iso8601), source: "ios"
        )
        let pending = PendingSave(url: "", collectionId: collectionId, text: text)
        return await insert(temp, pending: draining ? nil : pending) { try await self.api.createNote(text, collectionId: collectionId) }
    }

    /// Keeps a JPEG on the device first, so the card shows instantly and stays viewable offline,
    /// then uploads it. The local file follows the link to its server id.
    @discardableResult
    public func saveImage(_ raw: Data, caption: String? = nil, collectionId: LinkCollection.ID? = nil, draining: Bool = false) async -> LinkItem? {
        guard let jpeg = LocalImages.prepare(raw) else {
            toasts.show(String(localized: "That image couldn't be read."))
            return nil
        }
        let tempID = "local-\(UUID().uuidString)"
        LocalImages.write(jpeg, id: tempID)
        let caption = caption?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
        // Read on the device before the card appears, so it's searchable at once, offline, on any plan.
        let text = await LocalImages.text(in: jpeg)
        let temp = LinkItem(
            id: tempID, url: "", domain: "", title: LocalImages.title(caption: caption, text: text), excerpt: text,
            tint: "#17181B", stripe: "#FFFFFF", initial: "▣", contentType: .image,
            collectionId: collectionId ?? inboxID, tags: [], size: .M, status: .crawling,
            createdAt: Date().formatted(.iso8601), source: "ios"
        )
        let pending = PendingSave(url: "", title: caption, collectionId: collectionId, imageFile: tempID)
        let saved = await insert(temp, pending: draining ? nil : pending) {
            try await self.api.createImage(jpeg, collectionId: collectionId, caption: caption, text: text.nilIfEmpty)
        }
        if let saved { LocalImages.rename(tempID, to: saved.id) } else { LocalImages.remove(tempID) }
        return saved
    }

    /// A note's text is the note: the title follows its first line.
    public func setNoteText(_ id: LinkItem.ID, _ text: String) {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, link(id)?.excerpt != text else { return }
        let before = change([id]) { $0.excerpt = text; $0.title = noteTitle(text) }
        sync(.noteText(id, text)) { [weak self] in self?.put(before) }
    }

    public func move(_ ids: Set<LinkItem.ID>, to target: LinkCollection.ID) {
        let ids = Array(ids)
        let before = change(ids) { $0.collectionId = target }
        sync(.move(ids, to: target)) { [weak self] in self?.put(before) }
        signals.log("move", linkIds: ids, collectionId: target)
        undo.register(String(localized: "Moved to \(name(of: target))")) { [weak self] in self?.revertCollections(before) }
    }

    private func revertCollections(_ before: [LinkItem]) {
        let now = before.compactMap { links[$0.id] }
        for l in before { links[l.id]?.collectionId = l.collectionId }
        for (cid, group) in Dictionary(grouping: before, by: \.collectionId) {
            let ids = group.map(\.id)
            sync(.move(ids, to: cid)) { [weak self] in self?.put(now) }
        }
    }

    public func setPinned(_ id: LinkItem.ID, _ pinned: Bool) {
        guard let link = self.link(id), link.deleted != true, link.archived != true else { return }
        guard !pinned || link.pinned == true || live.filter({ $0.pinned == true }).count < 2 else {
            toasts.show(Self.message(for: AppError.pinLimit))
            return
        }
        change([id]) { $0.pinned = pinned }
        sync(.pin(id, pinned)) { [weak self] in
            // Restore only this field; other edits may have happened while syncing.
            self?.change([id]) { if $0.pinned == pinned { $0.pinned = link.pinned } }
        }
        toasts.show(pinned ? String(localized: "Pinned to top") : String(localized: "Unpinned"))
    }

    public func setFavorite(_ id: LinkItem.ID, _ on: Bool) {
        let before = change([id]) { $0.favorite = on }
        sync(.patch(id, note: nil, favorite: on)) { [weak self] in self?.put(before) }
        toasts.show(on ? String(localized: "Added to favorites") : String(localized: "Removed from favorites"))
    }

    /// They opened it, its page here or the original. Only the first time counts.
    public func markOpened(_ id: LinkItem.ID) {
        guard let link = link(id), link.openedAt == nil else { return }
        change([id]) { $0.openedAt = Date().formatted(.iso8601) }
        sync(.opened(id)) { [weak self] in self?.change([id]) { $0.openedAt = nil } }
    }

    public func setNote(_ id: LinkItem.ID, _ text: String) {
        let before = change([id]) { $0.note = text.isEmpty ? nil : text }
        sync(.patch(id, note: text, favorite: nil)) { [weak self] in self?.put(before) }
        toasts.show(String(localized: "Note saved"))
    }

    public func addHighlight(_ id: LinkItem.ID, quote: String) {
        let before = change([id]) { $0.highlights = ($0.highlights ?? []) + [Highlight(id: "local-\(UUID().uuidString)", quote: quote)] }
        sync(.highlight(id, quote: quote)) { [weak self] in self?.put(before) }
        toasts.show(String(localized: "Highlighted"))
    }

    public func tag(_ ids: Set<LinkItem.ID>, _ tag: String) {
        let tag = tag.hasPrefix("#") ? String(tag.dropFirst()) : tag
        guard !tag.isEmpty else { return }
        let ids = Array(ids)
        let before = change(ids) { if !$0.tags.contains(tag) { $0.tags.append(tag) } }
        sync(.tag(ids, tag)) { [weak self] in self?.put(before) }
        toasts.show(String(localized: "Tagged \(ids.count.linkCount) #\(tag)"))
    }

    public func archive(_ ids: Set<LinkItem.ID>) {
        let ids = Array(ids)
        let before = change(ids) { $0.archived = true; if $0.pinned == true { $0.pinned = false } }
        sync(.archive(ids)) { [weak self] in self?.put(before) }
        undo.register(String(localized: "Archived \(ids.count.linkCount)")) { [weak self] in
            // BACKEND: no unarchive endpoint (10-decisions open question 4); Undo is local until one exists.
            self?.put(before.map { var link = $0; if link.pinned == true { link.pinned = false }; return link })
        }
    }

    public func trash(_ ids: Set<LinkItem.ID>, announce: Bool = true) {
        let ids = Array(ids)
        let before = change(ids) { $0.deleted = true; if $0.pinned == true { $0.pinned = false } }
        let now = Date()
        for l in before { trashedAt[l.id] = now }
        sync(.trash(ids)) { [weak self] in self?.put(before) }
        guard announce else { return }
        undo.register(ids.count == 1 ? String(localized: "Moved to Trash") : String(localized: "\(ids.count) links moved to Trash")) { [weak self] in
            self?.restore(Set(ids), announce: false)
        }
    }

    public func restore(_ ids: Set<LinkItem.ID>, announce: Bool = true) {
        let ids = Array(ids)
        let before = change(ids) { $0.deleted = false }
        sync(.restore(ids)) { [weak self] in self?.put(before) }
        if announce, let first = before.first { toasts.show(String(localized: "Restored to \(name(of: first.collectionId))")) }
    }

    /// Final. The caller has already confirmed.
    public func purge(_ ids: Set<LinkItem.ID>) {
        let ids = Array(ids)
        let before = ids.compactMap { links[$0] }
        let oldOrder = order
        for id in ids { links[id] = nil; LocalImages.remove(id) }
        order.removeAll { ids.contains($0) }
        sync(.purge(ids)) { [weak self] in self?.put(before); self?.order = oldOrder }
    }

    public func emptyTrash() {
        purge(Set(trash.map(\.id)))
        toasts.show(String(localized: "Trash emptied"))
    }

    func syncPriceAlert(id: LinkItem.ID, threshold: Double, currency: String, before: [LinkItem]) {
        sync(.priceAlert(id, threshold: threshold, currency: currency)) { [weak self] in self?.put(before) }
    }

    /// Opening a link saved without its AI step, on Pro: the server runs it (`enrichLink`) and the link shows the
    /// summary, type and tags. One try per link per launch, and nothing to say if it fails. Edits made meanwhile stay.
    public func enrichIfPending(_ id: LinkItem.ID) async {
        guard isPro, aiConsent == true, links[id]?.aiPending == true, enriching.insert(id).inserted else { return }
        guard let done = try? await api.enrichLink(id), var link = links[id] else { return }
        link.excerpt = done.excerpt
        link.contentType = done.contentType
        link.product = link.product ?? done.product
        for tag in done.tags where !link.tags.contains(tag) { link.tags.append(tag) }
        link.aiPending = false
        links[id] = link
    }

    // MARK: - Collection intents

    public func createCollection(name: String, color: String, icon: String? = nil) async -> LinkCollection? {
        do {
            let c = try await api.createCollection(name: name, color: color, icon: icon)
            collections.append(c)
            return c
        } catch {
            report(error)
            return nil
        }
    }

    public func createFilter(name: String, query: String) async -> LinkCollection? {
        do {
            let c = try await api.createFilter(name: name, query: query)
            collections.append(c)
            toasts.show(String(localized: "Saved as a filter in Collections"))
            return c
        } catch {
            report(error)
            return nil
        }
    }

    public func rename(_ id: LinkCollection.ID, to newName: String) {
        guard let i = collections.firstIndex(where: { $0.id == id }) else { return }
        let old = collections[i]
        collections[i].name = newName
        sync(.rename(id, name: newName)) { [weak self] in self?.replaceCollection(id, with: old) }
    }

    private func replaceCollection(_ id: LinkCollection.ID, with c: LinkCollection) {
        if let i = collections.firstIndex(where: { $0.id == id }) { collections[i] = c }
    }

    /// Moves the collection's links to Unsorted and deletes it. Undo recreates it.
    public func dissolve(_ id: LinkCollection.ID) {
        guard let i = collections.firstIndex(where: { $0.id == id }), collections[i].isInbox != true else { return }
        let c = collections[i]
        let inbox = inboxID
        let memberIDs = ordered.filter { $0.collectionId == id && $0.deleted != true }.map(\.id)
        let before = change(memberIDs) { $0.collectionId = inbox }
        collections.remove(at: i)
        sync(.dissolve(id, members: memberIDs, inbox: inbox)) { [weak self] in self?.collections.insert(c, at: i); self?.put(before) }
        undo.register(String(localized: "\(c.name) dissolved — \(memberIDs.count.linkCount) back in Unsorted")) { [weak self] in
            self?.undissolve(c, at: i, before: before)
        }
    }

    private func undissolve(_ c: LinkCollection, at i: Int, before: [LinkItem]) {
        collections.insert(c, at: min(i, collections.count))
        put(before.map { var l = links[$0.id] ?? $0; l.collectionId = c.id; return l })
        let ids = before.map(\.id)
        let api = api
        // BACKEND: no restore-collection endpoint; Undo recreates it with a new id and loses `reasoning`/`createdBy`.
        enqueue { [weak self] in
            do {
                let new = try await api.createCollection(name: c.name, color: c.color, icon: c.icon)
                self?.remapCollection(c.id, to: new.id)
                if !ids.isEmpty { try await api.bulk(.move(to: new.id), ids: ids) }
            } catch {
                self?.report(error)
            }
        }
    }

    private func remapCollection(_ old: LinkCollection.ID, to new: LinkCollection.ID) {
        guard let i = collections.firstIndex(where: { $0.id == old }) else { return }
        let c = collections[i]
        collections[i] = LinkCollection(id: new, name: c.name, color: c.color, isSmart: c.isSmart, smartQuery: c.smartQuery,
                                        isInbox: c.isInbox, reasoning: c.reasoning, createdBy: c.createdBy, icon: c.icon)
        for l in ordered where l.collectionId == old { links[l.id]?.collectionId = new }
    }

    // MARK: - Sharing

    public func sharedCollection(token: String) async throws -> SharedCollection {
        try await api.sharedCollection(token: token)
    }

    /// Online only: the server makes the token. Sharing off kills the old link for good. False if it didn't go through.
    @discardableResult
    public func setShared(_ id: LinkCollection.ID, _ shared: Bool) async -> Bool {
        do {
            let token = try await api.setShared(id, shared)
            if let i = collections.firstIndex(where: { $0.id == id }) { collections[i].shareToken = token }
            return true
        } catch {
            report(error)
            return false
        }
    }

    public func setDisplayName(_ name: String) async {
        do { displayName = try await api.setDisplayName(name) } catch { report(error) }
    }

    /// Their answer about AI. Links opened before they said yes get their AI step the next time they're opened.
    public func setAIConsent(_ allowed: Bool) async {
        do {
            aiConsent = try await api.setAIConsent(allowed)
            enriching = []
        } catch { report(error) }
    }

    /// A viewer's Save from a shared collection: `linkIds` land in the inbox; nil saves all of it as a new collection.
    @discardableResult
    public func saveFromShare(token: String, linkIds: [LinkItem.ID]?) async -> SavedFromShare? {
        do {
            let saved = try await api.saveFromShare(token: token, linkIds: linkIds)
            if let c = saved.collection { collections.append(c) }
            for l in saved.links { links[l.id] = l }
            order.insert(contentsOf: saved.links.map(\.id), at: 0)
            toasts.show(saved.collection.map { String(localized: "Saved “\($0.name)” — \(saved.links.count.linkCount)") } ?? String(localized: "Saved to \(name(of: inboxID))"))
            return saved
        } catch {
            report(error)
            return nil
        }
    }

    /// The server takes a few seconds, and Settings says so.
    public private(set) var isDeletingAccount = false

    /// Deletes the account on the server (`deleteAccount`), and this library with it. A local library isn't the
    /// account's: pass the account's `server` library, which goes, and this one stays on screen (S18).
    public func deleteAccount(on server: (any AnyLinkAPI)? = nil) async -> Bool {
        guard !isDeletingAccount else { return false }
        isDeletingAccount = true
        defer { isDeletingAccount = false }
        do {
            try await (server ?? api).deleteAccount()
            if server == nil { reset() }
            return true
        } catch {
            report(error)
            return false
        }
    }

    public func deleteEmptyCollections() async {
        do {
            let ids = try await api.deleteEmptyCollections()
            collections.removeAll { ids.contains($0.id) }
            toasts.show(String(localized: "Removed \(ids.count) empty collections"))
        } catch {
            report(error)
        }
    }
}
