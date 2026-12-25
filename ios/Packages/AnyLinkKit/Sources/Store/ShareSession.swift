import Foundation
import Observation
import Models
import Networking
import Persistence

/// S9: the share extension. Saves at once (principle 1); edits afterwards are optional. No LibraryStore here.
@MainActor @Observable
public final class ShareSession {
    /// What came in from the share sheet. Text with a link in it arrives as `.url`.
    public enum Payload: Sendable {
        case url(URL, title: String?)
        case note(String)
        case image(Data)
    }

    public enum Mode: Equatable, Sendable {
        case saving
        case saved            // on the server
        case pending          // waiting in the App Group for the app (a local library) or the network
        case noLink
    }

    public private(set) var mode: Mode = .saving
    public private(set) var url: URL?
    public private(set) var title: String?
    public private(set) var saved: LinkItem?
    public private(set) var collection: LinkCollection?
    /// `.note` / `.image` when the share wasn't a link; drives the extension's copy.
    public private(set) var kind: ContentType = .article
    public let recent: [LinkCollection]

    @ObservationIgnored let api: (any AnyLinkAPI)?
    @ObservationIgnored let cache: LocalCache?
    @ObservationIgnored private var pending: PendingSave?

    /// `api` is the server library's; nil for a local library (and in mock builds), where every save waits as a
    /// PendingSave for the app. The extension never opens the local library's CloudKit store.
    public init(api: (any AnyLinkAPI)?, cache: LocalCache?) {
        self.api = api
        self.cache = cache
        recent = Array((cache?.recentCollections() ?? []).prefix(4))
    }

    /// The app files a local library's saves and reads their pages when it next opens (S9).
    public var isLocal: Bool { api == nil }

    public var domain: String? {
        if kind == .note || kind == .image { return kind == .note ? String(localized: "Note") : String(localized: "Image") }
        return saved?.domain ?? url?.host().map { $0.hasPrefix("www.") ? String($0.dropFirst(4)) : $0 }
    }

    public var headline: String { String(localized: "Saved to \(collection?.name ?? String(localized: "Unsorted"))") }

    public func start(_ payload: Payload?) async {
        switch payload {
        case .url(let url, let title): await start(url: url, title: title)
        case .note(let text): await startNote(text)
        case .image(let data): await startImage(data)
        case nil: await start(url: nil, title: nil)
        }
    }

    private func startNote(_ text: String) async {
        kind = .note
        title = noteTitle(text)
        let pendingNote = PendingSave(url: "", text: text)
        guard let api else { savePending(pendingNote); return }
        do {
            saved = try await api.createNote(text, collectionId: nil)
            mode = .saved
        } catch {
            savePending(pendingNote)
        }
    }

    /// The file goes into the App Group first either way: it's the app's local copy, and it's what a
    /// pending save points at if the upload can't happen now.
    private func startImage(_ raw: Data) async {
        kind = .image
        title = String(localized: "Image")
        guard let jpeg = LocalImages.prepare(raw) else { mode = .noLink; return }
        let fileID = "share-\(UUID().uuidString)"
        LocalImages.write(jpeg, id: fileID)
        let pendingImage = PendingSave(url: "", imageFile: fileID)
        guard let api else { savePending(pendingImage); return }
        do {
            let text = await LocalImages.text(in: jpeg)
            let s = try await api.createImage(jpeg, collectionId: nil, caption: nil, text: text.nilIfEmpty)
            LocalImages.rename(fileID, to: s.id)
            saved = s
            mode = .saved
        } catch {
            savePending(pendingImage)
        }
    }

    public func start(url: URL?, title: String?) async {
        guard let url else { mode = .noLink; return }
        self.url = url
        self.title = title?.isEmpty == false ? title : nil
        guard let api else { savePending(); return }
        do {
            saved = try await api.createLink(LinkDraft(url: url.absoluteString, title: self.title))
            // The server reads the page and adds the summary and tags after this returns.
            mode = .saved
        } catch {
            savePending()
        }
    }

    private func savePending(_ save: PendingSave? = nil) {
        guard var p = save ?? url.map({ PendingSave(url: $0.absoluteString, title: title) }) else { return }
        p.collectionId = collection?.id
        pending = p
        cache?.upsertPendingSave(p)
        mode = .pending
    }

    public func move(to c: LinkCollection) async {
        collection = c
        if let saved, let api {
            try? await api.bulk(.move(to: c.id), ids: [saved.id])
        } else if var p = pending {
            p.collectionId = c.id
            pending = p
            cache?.upsertPendingSave(p)
        }
    }

    /// Done: keep the note.
    public func finish(note: String) async {
        let note = note.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !note.isEmpty else { return }
        if let saved, let api {
            try? await api.updateLink(saved.id, LinkPatch(note: note))
        } else if var p = pending {
            p.note = note
            cache?.upsertPendingSave(p)
        }
    }
}

extension LibraryStore {
    /// Saves what the share extension left in the App Group, or Pro ending did, oldest first, then clears them.
    public func drainPendingSaves(from cache: LocalCache) async {
        guard !drainingPendingSaves else { return }
        drainingPendingSaves = true
        defer { drainingPendingSaves = false }
        for p in cache.pendingSaves().sorted(by: { $0.createdAt < $1.createdAt }) {
            let saved: LinkItem?
            if let text = p.text {
                saved = await saveNote(text, collectionId: p.collectionId, draining: true)
            } else if let file = p.imageFile {
                guard let data = LocalImages.existing(for: file).flatMap({ try? Data(contentsOf: $0) }) else {
                    cache.removePendingSaves([p.id])   // the file is gone; nothing left to save
                    continue
                }
                saved = await saveImage(data, caption: p.title, collectionId: p.collectionId, draining: true)
                if let saved {
                    LocalImages.remove(file)
                    if let note = p.note { setNote(saved.id, note) }
                }
            } else {
                saved = await save(LinkDraft(url: p.url, title: p.title, collectionId: p.collectionId, tags: p.tags ?? [], note: p.note), draining: true)
            }
            if saved != nil { cache.removePendingSaves([p.id]) } else { break }
        }
    }

    /// The four collections used most recently, for the extension's "Move to" chips.
    public var recentCollections: [LinkCollection] {
        let latest = Dictionary(grouping: live, by: \.collectionId).mapValues { $0.map(\.createdAt).max() ?? "" }
        return userCollections.sorted { (latest[$0.id] ?? "") > (latest[$1.id] ?? "") }.prefix(4).map { $0 }
    }
}
