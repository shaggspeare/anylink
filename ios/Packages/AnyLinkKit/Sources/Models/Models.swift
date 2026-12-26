import Foundation

// MARK: - Enums

public enum CardSize: String, Codable, CaseIterable, Sendable { case S, M, L }
/// `note` and `image` aren't pages: `url` is empty (note) or the stored file (image), `domain` is empty,
/// and a note's text lives in `excerpt`.
public enum ContentType: String, Codable, CaseIterable, Sendable {
    case article, video, product, note, image, recipe

    /// A type this build doesn't know yet reads as an article, so one new type can't fail the whole library.
    public init(from decoder: Decoder) throws {
        self = ContentType(rawValue: try decoder.singleValueContainer().decode(String.self)) ?? .article
    }

    /// Sent as `X-AnyLink-Types`. The server gives builds that don't list a type `article` instead.
    public static let header = allCases.map(\.rawValue).joined(separator: ",")

    public var label: String {
        switch self {
        case .article: String(localized: "Article")
        case .video: String(localized: "Video")
        case .product: String(localized: "Product")
        case .note: String(localized: "Note")
        case .image: String(localized: "Image")
        case .recipe: String(localized: "Recipe")
        }
    }
}
public enum LinkStatus: String, Codable, Sendable { case crawling, ready, failed }

// MARK: - Supporting types

public struct Highlight: Codable, Identifiable, Hashable, Sendable {
    public let id: String
    public var quote: String
    public var note: String?
    public init(id: String, quote: String, note: String? = nil) { self.id = id; self.quote = quote; self.note = note }
}

public struct PriceSnapshot: Codable, Hashable, Sendable {
    public let date: String
    public let price: Double
    public init(date: String, price: Double) { self.date = date; self.price = price }
    public var day: Date? { Self.dayFormatter.date(from: date) }
    private static let dayFormatter: DateFormatter = {
        let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"; f.locale = Locale(identifier: "en_US_POSIX"); return f
    }()
}

public struct Variant: Codable, Hashable, Sendable {
    public let label: String
    public let swatch: String
}

public struct Spec: Codable, Hashable, Sendable {
    public let label: String
    public let value: String
}

public struct ProductDetails: Codable, Hashable, Sendable {
    public var retailer: String
    public var retailerInitial: String
    public var retailerColor: String
    public var code: String?
    public var price: Double?
    public var previousPrice: Double?
    public var currency: String
    public var inStock: Bool?
    public var delivery: String?
    public var rating: Double?
    public var reviewCount: Int?
    public var warranty: String?
    public var variants: [Variant]
    public var specs: [Spec]
    public var totalSpecCount: Int
    public var priceHistory: [PriceSnapshot]
    public var alertThreshold: Double?
}

/// What a template shows beyond the card (`links.template_data`), read from the page, never from AI. Which fields
/// are set depends on the content type.
public struct TemplateData: Codable, Hashable, Sendable {
    // article
    public var author: String?
    /// ISO 8601.
    public var publishedAt: String?
    // video
    /// "youtube", "vimeo" or the site's domain.
    public var provider: String?
    public var videoId: String?
    public var channel: String?
    public var durationSeconds: Int?
    // recipe
    public var ingredients: [String]?
    public var steps: [String]?
    public var prepMinutes: Int?
    public var cookMinutes: Int?
    public var totalMinutes: Int?
    public var yield: String?
}

extension TemplateData {
    /// Field by field, so one odd value from a web page can't fail the whole library.
    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        func get<T: Decodable>(_ key: CodingKeys) -> T? { try? c.decodeIfPresent(T.self, forKey: key) }
        self.init(author: get(.author), publishedAt: get(.publishedAt), provider: get(.provider), videoId: get(.videoId),
                  channel: get(.channel), durationSeconds: get(.durationSeconds), ingredients: get(.ingredients),
                  steps: get(.steps), prepMinutes: get(.prepMinutes), cookMinutes: get(.cookMinutes),
                  totalMinutes: get(.totalMinutes), yield: get(.yield))
    }
}

public struct ImportMeta: Codable, Hashable, Sendable {
    public var folder: String?
    public var savedAt: String?
    public var context: String?
    public init(folder: String? = nil, savedAt: String? = nil, context: String? = nil) {
        self.folder = folder; self.savedAt = savedAt; self.context = context
    }
}

// MARK: - LinkItem

public struct LinkItem: Codable, Identifiable, Hashable, Sendable {
    /// A `var` so a lapse can keep this device's id on the server's copy of a link (`LibraryRules.union`).
    public var id: String
    public var url: String
    public var domain: String
    public var title: String
    public var excerpt: String
    public var articleText: [String]?
    public var heroImage: String?
    public var tint: String
    public var stripe: String
    public var initial: String
    public var contentType: ContentType
    public var readingTimeMinutes: Int?
    public var collectionId: String
    public var tags: [String]
    public var size: CardSize
    public var position: Int?
    public var status: LinkStatus
    public var createdAt: String
    public var source: String?
    public var importMeta: ImportMeta?
    public var note: String?
    public var favorite: Bool?
    public var pinned: Bool?
    public var httpStatus: Int?
    public var archived: Bool?
    public var deleted: Bool?
    public var highlights: [Highlight]?
    public var product: ProductDetails?
    public var templateData: TemplateData?
    /// Saved without the AI step (a free crawl, or an upload). Opening it on Pro runs `enrichLink`.
    public var aiPending: Bool?
    /// The id it had in a local library before the upgrade uploaded it. Set by the server.
    public var clientId: String?
    /// When it was first opened, here or on the web. Links opened before this was kept have none.
    public var openedAt: String?

    public init(id: String, url: String, domain: String, title: String, excerpt: String, articleText: [String]? = nil, heroImage: String? = nil, tint: String, stripe: String, initial: String, contentType: ContentType, readingTimeMinutes: Int? = nil, collectionId: String, tags: [String], size: CardSize, position: Int? = nil, status: LinkStatus, createdAt: String, source: String? = nil, importMeta: ImportMeta? = nil, note: String? = nil, favorite: Bool? = nil, pinned: Bool? = nil, httpStatus: Int? = nil, archived: Bool? = nil, deleted: Bool? = nil, highlights: [Highlight]? = nil, product: ProductDetails? = nil, templateData: TemplateData? = nil, aiPending: Bool? = nil, clientId: String? = nil, openedAt: String? = nil) {
        self.id = id; self.url = url; self.domain = domain; self.title = title; self.excerpt = excerpt; self.articleText = articleText; self.heroImage = heroImage; self.tint = tint; self.stripe = stripe; self.initial = initial; self.contentType = contentType; self.readingTimeMinutes = readingTimeMinutes; self.collectionId = collectionId; self.tags = tags; self.size = size; self.position = position; self.status = status; self.createdAt = createdAt; self.source = source; self.importMeta = importMeta; self.note = note; self.favorite = favorite; self.pinned = pinned; self.httpStatus = httpStatus; self.archived = archived; self.deleted = deleted; self.highlights = highlights; self.product = product; self.templateData = templateData; self.aiPending = aiPending; self.clientId = clientId; self.openedAt = openedAt
    }
}

public extension LinkItem {
    var isBroken: Bool {
        guard let s = httpStatus else { return false }
        return [0, 1, 404, 410].contains(s)
    }

    var hasNote: Bool { note != nil && !(note!.isEmpty) }

    var readingMeta: String? {
        switch contentType {
        case .video: return "\u{25B6}\u{FE0E} \(contentType.label)"
        case .product:
            guard let p = product, let price = p.price else { return nil }
            return "\(p.currency)\(Int(price.rounded()).formatted(.number.grouping(.automatic)))"
        case .article:
            guard let m = readingTimeMinutes else { return nil }
            return String(localized: "\(m) min read")
        case .recipe: return contentType.label
        case .note, .image: return nil
        }
    }

    var isNote: Bool { contentType == .note }
    var isImage: Bool { contentType == .image }

    /// What a row shows where a link shows its domain.
    var sourceLabel: String {
        switch contentType {
        case .note, .image: contentType.label
        default: domain
        }
    }

    var retailerShortName: String? {
        domain.split(separator: ".").first.map(String.init)
    }
}

// MARK: - LinkCollection

public struct LinkCollection: Codable, Identifiable, Hashable, Sendable {
    public let id: String
    /// The inbox is called "Unsorted" everywhere it's stored; here it reads in the app's language.
    public var name: String {
        get { isInbox == true ? String(localized: "Unsorted") : storedName }
        set { storedName = newValue }
    }
    private var storedName: String
    public var color: String
    public var isSmart: Bool?
    public var smartQuery: String?
    public var isInbox: Bool?
    public var reasoning: String?
    public var createdBy: String?
    /// An emoji shown in place of the colour dot.
    public var icon: String?
    /// Set while the collection is shared: anyone with `/s/<shareToken>` can view it.
    public var shareToken: String?

    public init(id: String, name: String, color: String, isSmart: Bool? = nil, smartQuery: String? = nil, isInbox: Bool? = nil, reasoning: String? = nil, createdBy: String? = nil, icon: String? = nil, shareToken: String? = nil) {
        self.id = id; self.storedName = name; self.color = color; self.isSmart = isSmart; self.smartQuery = smartQuery; self.isInbox = isInbox; self.reasoning = reasoning; self.createdBy = createdBy; self.icon = icon; self.shareToken = shareToken
    }

    private enum CodingKeys: String, CodingKey {
        case id, storedName = "name", color, isSmart, smartQuery, isInbox, reasoning, createdBy, icon, shareToken
    }

    /// The inbox and filters can't be shared.
    public var isShareable: Bool { isSmart != true && isInbox != true }
}

/// What a share link shows (`GET /api/v1/shared/<token>`): the collection's live links, cut down to what a
/// viewer may see — no tags, highlights or price history.
public struct SharedCollection: Codable, Hashable, Sendable {
    public let name: String
    public let color: String
    public let icon: String?
    /// The owner's display name, if they set one.
    public let ownerName: String?
    public let links: [LinkItem]

    public init(name: String, color: String, icon: String? = nil, ownerName: String? = nil, links: [LinkItem]) {
        self.name = name; self.color = color; self.icon = icon; self.ownerName = ownerName; self.links = links
    }
}

/// `saveFromShare`'s answer: the copies, plus the new collection when the whole thing was saved.
public struct SavedFromShare: Codable, Sendable {
    public let links: [LinkItem]
    public let collection: LinkCollection?

    public init(links: [LinkItem], collection: LinkCollection? = nil) {
        self.links = links; self.collection = collection
    }
}

// MARK: - Crawl types

public struct CrawlResult: Codable, Sendable, Hashable {
    public let domain: String
    public let canonicalUrl: String
    public let title: String
    public let excerpt: String
    public let articleText: [String]
    public let heroImage: String?
    public let favicon: String?
    public let tint: String
    public let stripe: String
    public let initial: String
    public let contentType: ContentType
    public let suggestedTags: [String]
    public let readingTimeMinutes: Int?
    public let excerptOnly: Bool?
    public let product: ProductDetails?
    public let templateData: TemplateData?
}

public struct CrawlFailure: Codable, Sendable, Hashable {
    public let reason: String
    public let domain: String?
    public let tint: String?
    public let stripe: String?
    public let initial: String?
    public let suggestedTitle: String?

    public init(reason: String, domain: String? = nil, tint: String? = nil, stripe: String? = nil, initial: String? = nil, suggestedTitle: String? = nil) {
        self.reason = reason; self.domain = domain; self.tint = tint; self.stripe = stripe; self.initial = initial; self.suggestedTitle = suggestedTitle
    }
}

public enum CrawlEvent: Sendable {
    case step(String)
    case preview(CrawlResult)
    case done(CrawlResult)
    case failed(CrawlFailure)
}

extension CrawlEvent: Decodable {
    private enum K: String, CodingKey { case type, step, result }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: K.self)
        switch try c.decode(String.self, forKey: .type) {
        case "step": self = .step(try c.decode(String.self, forKey: .step))
        case "preview": self = .preview(try c.decode(CrawlResult.self, forKey: .result))
        case "done": self = .done(try c.decode(CrawlResult.self, forKey: .result))
        default: self = .failed(try CrawlFailure(from: decoder))
        }
    }
}

// MARK: - LinkDraft

public struct LinkDraft: Sendable {
    public var url: String
    public var title: String?
    public var excerpt: String?
    public var collectionId: String?
    public var tags: [String]
    public var size: CardSize
    public var note: String?
    public var crawl: CrawlResult?

    public init(url: String, title: String? = nil, excerpt: String? = nil, collectionId: String? = nil, tags: [String] = [], size: CardSize = .M, note: String? = nil, crawl: CrawlResult? = nil) {
        self.url = url; self.title = title; self.excerpt = excerpt; self.collectionId = collectionId; self.tags = tags; self.size = size; self.note = note; self.crawl = crawl
    }
}

// MARK: - API support types

public struct LibrarySnapshot: Sendable, Codable, Equatable {
    public let links: [LinkItem]
    public let trashed: [LinkItem]
    public let collections: [LinkCollection]
    /// What they appear as on shared collections; nil until they pick one.
    public var displayName: String?
    /// "pro" or "free", decided by the server. Missing (an older server or cache) reads as free.
    public var plan: String?
    /// Whether their saves may go to Anthropic; nil until they answer, which counts as no.
    public var aiConsent: Bool?

    public init(links: [LinkItem], trashed: [LinkItem], collections: [LinkCollection], displayName: String? = nil, plan: String? = nil,
                aiConsent: Bool? = nil) {
        self.links = links; self.trashed = trashed; self.collections = collections; self.displayName = displayName; self.plan = plan
        self.aiConsent = aiConsent
    }

    public var isPro: Bool { plan == "pro" }
}

public struct LinkPatch: Sendable {
    public var note: String?
    public var favorite: Bool?
    public var pinned: Bool?
    public var size: CardSize?
    public var collectionId: String?
    /// Opened for the first time.
    public var opened: Bool
    public init(note: String? = nil, favorite: Bool? = nil, pinned: Bool? = nil, size: CardSize? = nil, collectionId: String? = nil, opened: Bool = false) {
        self.note = note; self.favorite = favorite; self.pinned = pinned; self.size = size; self.collectionId = collectionId; self.opened = opened
    }
}

public enum BulkAction: Sendable {
    case move(to: String)
    case tag(String)
    case archive, trash, restore, purge
}

/// `/api/import/check` NDJSON line. `progress` carries `dead` as a count; `done` carries the dead links.
public struct LinkCheckEvent: Sendable, Equatable {
    public let type: String
    public let total: Int?
    public let checked: Int?
    public let dead: [DeadLink]?
    public let deadCount: Int?
    public let remaining: Int?
    public let reason: String?

    public struct DeadLink: Codable, Sendable, Equatable {
        public let id: String
        public let url: String
        public let title: String
        public let status: Int
        public init(id: String, url: String, title: String, status: Int) { self.id = id; self.url = url; self.title = title; self.status = status }
    }

    public init(type: String, total: Int? = nil, checked: Int? = nil, dead: [DeadLink]? = nil, deadCount: Int? = nil, remaining: Int? = nil, reason: String? = nil) {
        self.type = type; self.total = total; self.checked = checked; self.dead = dead; self.deadCount = deadCount; self.remaining = remaining; self.reason = reason
    }
}

extension LinkCheckEvent: Decodable {
    private enum K: String, CodingKey { case type, total, checked, dead, remaining, reason }
    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: K.self)
        type = try c.decode(String.self, forKey: .type)
        total = try c.decodeIfPresent(Int.self, forKey: .total)
        checked = try c.decodeIfPresent(Int.self, forKey: .checked)
        remaining = try c.decodeIfPresent(Int.self, forKey: .remaining)
        reason = try c.decodeIfPresent(String.self, forKey: .reason)
        if let list = try? c.decodeIfPresent([DeadLink].self, forKey: .dead) {
            dead = list; deadCount = list.count
        } else {
            dead = nil; deadCount = try? c.decodeIfPresent(Int.self, forKey: .dead)
        }
    }
}

/// One `uploadLibrary` call (the upgrade): every collection of a local library, and a batch of its links.
public struct LibraryUpload: Encodable, Sendable {
    public var collections: [LinkCollection]
    public var links: [Link]

    /// A link as the server takes it: the `LinkItem`, and an image item's JPEG, sent as base64.
    public struct Link: Encodable, Sendable {
        public var item: LinkItem
        public var image: Data?
        public init(item: LinkItem, image: Data? = nil) { self.item = item; self.image = image }

        private enum K: String, CodingKey { case image }
        public func encode(to encoder: Encoder) throws {
            try item.encode(to: encoder)
            var c = encoder.container(keyedBy: K.self)
            try c.encodeIfPresent(image?.base64EncodedString(), forKey: .image)
        }
    }

    public init(collections: [LinkCollection], links: [Link]) { self.collections = collections; self.links = links }
}

/// One link from an export file. Matches the backend's `ImportedLink`.
public struct ImportItem: Codable, Hashable, Sendable {
    public var url: String
    public var title: String
    public var source: String          // "chrome" | "safari" | "telegram" | "whatsapp" | "text" | "readlater"
    public var meta: ImportMeta
    /// The user's own tags and note, where the export has them. They land on the link itself.
    public var tags: [String]?
    public var note: String?
    public init(url: String, title: String, source: String, meta: ImportMeta = ImportMeta(), tags: [String]? = nil, note: String? = nil) {
        self.url = url; self.title = title; self.source = source; self.meta = meta; self.tags = tags; self.note = note
    }
}

public struct ImportResult: Codable, Sendable {
    public let links: [LinkItem]
    public let skipped: Int
    public init(links: [LinkItem], skipped: Int) { self.links = links; self.skipped = skipped }
}

/// Matches the backend's `Priorities` (`groupInbox`).
public struct GroupingPriorities: Codable, Sendable, Equatable {
    public var focus: String
    public var topics: [String]
    public var kept: [String]
    public var killed: [String]
    public var avoid: String
    public init(focus: String = "", topics: [String] = [], kept: [String] = [], killed: [String] = [], avoid: String = "") {
        self.focus = focus; self.topics = topics; self.kept = kept; self.killed = killed; self.avoid = avoid
    }
}

public struct GroupedResult: Codable, Sendable, Equatable {
    public let collection: LinkCollection
    public let linkIds: [String]
    public let reasoning: String
    public init(collection: LinkCollection, linkIds: [String], reasoning: String) {
        self.collection = collection; self.linkIds = linkIds; self.reasoning = reasoning
    }
}

public struct Signal: Codable, Sendable {
    public let action: String
    public let linkId: String?
    public let linkIds: [String]?
    public let collectionId: String?
    public let payload: [String: String]?

    public init(action: String, linkId: String? = nil, linkIds: [String]? = nil, collectionId: String? = nil, payload: [String: String]? = nil) {
        self.action = action; self.linkId = linkId; self.linkIds = linkIds; self.collectionId = collectionId; self.payload = payload
    }
}

// MARK: - Errors

public enum AppError: Error, Equatable, Sendable {
    /// `proRequired`: the server answered `{ "ok": false, "reason": "pro" }`; a free account can't do that.
    case offline, unauthorized, notFound, server(Int), invalidURL, decoding, unknown, pinLimit, proRequired
}

public extension Int {
    /// "1 link", "12 links", "1,284 links". The plural forms of other languages are in the string catalogs; "1 link"
    /// is its own key so English is right where there's no catalog (the package's tests).
    var linkCount: String { self == 1 ? String(localized: "1 link") : String(localized: "\(self) links") }
}
