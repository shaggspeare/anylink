import Foundation
import Models

// MARK: - AnyLinkAPI protocol

public protocol AnyLinkAPI: Sendable {
    func crawl(_ url: URL) async -> AsyncThrowingStream<CrawlEvent, Error>
    func checkImportedLinks() async -> AsyncThrowingStream<LinkCheckEvent, Error>
    func library(since: Date?) async throws -> LibrarySnapshot
    func createLink(_ draft: LinkDraft) async throws -> LinkItem
    func createNote(_ text: String, collectionId: LinkCollection.ID?) async throws -> LinkItem
    /// `data` is a prepared JPEG or GIF (`LocalImages.prepare`); the server re-encodes and stores it. `text` is what
    /// Vision read off it (`LocalImages.text`): the server keeps it until its own model reads the image.
    func createImage(_ data: Data, collectionId: LinkCollection.ID?, caption: String?, text: String?) async throws -> LinkItem
    func setNoteText(_ id: LinkItem.ID, _ text: String) async throws
    func updateLink(_ id: LinkItem.ID, _ patch: LinkPatch) async throws
    func bulk(_ action: BulkAction, ids: [LinkItem.ID]) async throws
    func reorder(_ ids: [LinkItem.ID]) async throws
    func reorderCollections(_ ids: [LinkCollection.ID]) async throws
    func createCollection(name: String, color: String, icon: String?) async throws -> LinkCollection
    func createFilter(name: String, query: String) async throws -> LinkCollection
    func updateCollection(_ id: LinkCollection.ID, name: String) async throws
    func deleteCollection(_ id: LinkCollection.ID) async throws -> [LinkItem.ID]
    func deleteEmptyCollections() async throws -> [LinkCollection.ID]
    func addHighlight(_ id: LinkItem.ID, quote: String) async throws
    func setPriceAlert(_ id: LinkItem.ID, threshold: Double, currency: String) async throws
    func importLinks(_ items: [ImportItem]) async throws -> ImportResult
    func groupInbox(_ priorities: GroupingPriorities) async throws -> [GroupedResult]
    func logSignal(_ signal: Signal) async
    /// The one-time code from signing in with Apple. The server keeps what it buys, and `deleteAccount` ends that grant
    /// with it, so deleting never has to open Apple's sheet.
    func keepAppleGrant(_ code: String) async throws
    func deleteAccount() async throws
    /// Sharing on returns the share token (kept if already shared); off returns nil and kills the old link.
    func setShared(_ id: LinkCollection.ID, _ shared: Bool) async throws -> String?
    /// Blank clears it. Returns what was stored.
    func setDisplayName(_ name: String) async throws -> String?
    /// Whether their saves may go to Anthropic. Returns what was stored.
    func setAIConsent(_ allowed: Bool) async throws -> Bool
    /// Public: no account needed. `.notFound` once sharing is off.
    func sharedCollection(token: String) async throws -> SharedCollection
    /// `linkIds` go to the inbox; nil copies the whole collection into a new one.
    func saveFromShare(token: String, linkIds: [LinkItem.ID]?) async throws -> SavedFromShare
    /// Pro: the library as an HTML, JSON or CSV file in the temp directory (`GET /api/v1/export`).
    func export(format: ExportFormat) async throws -> URL
    /// Pro: a batch of a local library into the server library (the upgrade). What's already there merges, so sending a
    /// batch again creates nothing.
    func uploadLibrary(_ upload: LibraryUpload) async throws
    /// Pro: the AI step for a link saved without it (`aiPending`). The link as it is now, or nil when there's nothing to do.
    func enrichLink(_ id: LinkItem.ID) async throws -> LinkItem?
}

public extension AnyLinkAPI {
    // Defaults so test doubles that only care about links don't have to stub these.
    func keepAppleGrant(_ code: String) async throws { throw AppError.server(501) }
    func createNote(_ text: String, collectionId: LinkCollection.ID?) async throws -> LinkItem { throw AppError.server(501) }
    func createImage(_ data: Data, collectionId: LinkCollection.ID?, caption: String?, text: String?) async throws -> LinkItem { throw AppError.server(501) }
    func setNoteText(_ id: LinkItem.ID, _ text: String) async throws { throw AppError.server(501) }
    func setShared(_ id: LinkCollection.ID, _ shared: Bool) async throws -> String? { throw AppError.server(501) }
    func setAIConsent(_ allowed: Bool) async throws -> Bool { throw AppError.server(501) }
    func setDisplayName(_ name: String) async throws -> String? { throw AppError.server(501) }
    func sharedCollection(token: String) async throws -> SharedCollection { throw AppError.server(501) }
    func saveFromShare(token: String, linkIds: [LinkItem.ID]?) async throws -> SavedFromShare { throw AppError.server(501) }
    /// Export is Pro and reads the server library, so a client without one says it's Pro.
    func export(format: ExportFormat) async throws -> URL { throw AppError.proRequired }
    /// Only a server library takes an upload.
    func uploadLibrary(_ upload: LibraryUpload) async throws { throw AppError.server(501) }
    /// Only a server library runs the AI step.
    func enrichLink(_ id: LinkItem.ID) async throws -> LinkItem? { nil }
}

// MARK: - NDJSON decoder

public enum NDJSONDecoder {
    public static func decodeLine<T: Decodable>(_ line: String, as type: T.Type) throws -> T {
        guard let data = line.data(using: .utf8) else { throw AppError.decoding }
        return try JSONDecoder().decode(type, from: data)
    }

    public static func delayMs(from line: String) -> Int? {
        guard let data = line.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
        return obj["_delayMs"] as? Int
    }
}
