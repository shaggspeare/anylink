# 05 · Data, API, auth and sync

## 1. Models (`AnyLinkKit/Sources/Models`)

Copy the Swift structs from `spec/02-features-and-ios-native.md` §3 (`CardSize`, `ContentType`, `LinkStatus`,
`Highlight`, `PriceSnapshot`, `Variant`, `Spec`, `ProductDetails`, `ImportMeta`, `LinkItem`, `LinkCollection`).
Then apply these changes:

- Every type is `Sendable`. IDs get a typealias (`LinkItem.ID = String`).
- `createdAt`: decode ISO 8601 into `Date`, using a custom `JSONDecoder` date strategy that accepts fractional seconds.
- `PriceSnapshot.date` stays `String` (`YYYY-MM-DD`), with a computed `day: Date?`.
- `tint`, `stripe` and `color` stay hex `String`s in the model. `DesignSystem` provides `Color(hexString:)`.
- Add computed helpers in an extension, not stored:
  - `isBroken`: `httpStatus ∈ {0, 1, 404, 410}`
  - `isDuplicate`: requires the library, so it lives on the store
  - `hasNote`
  - `readingMeta`: "6 min read" / "48:12" / price string
  - `retailerShortName`: the first domain label, e.g. "rozetka"
- `LinkDraft`: what the Add sheet and the share extension send:
  `url, title, excerpt, collectionId, tags, size (.M), note, crawl: CrawlResult?`.
- `CrawlResult`, `CrawlFailure`, `CrawlEvent`: copy verbatim from spec §6.1, including the custom `Decodable`.
- `Query`: lives in `QueryLanguage` (`06-query-language.md`).

## 2. API protocol (`Networking`)

The backend lives in this same repo (`../src`). It already serves the web app's functions over HTTP, so
`LiveAPI` maps each method onto an existing endpoint. Full reference: `../docs/ios/03-api.md`.

- `GET /api/v1/library` returns `LibrarySnapshot`.
- `POST /api/v1/actions/<name>` runs the export `<name>` of `../src/lib/db/actions.ts`. The body is the arguments
  as a JSON array, and the response is the return value as JSON (`null` for void). Errors are `{ "error": "…" }`
  with 400, 401 or 404.
- Every `/api/v1` call sends `Authorization: Bearer <Supabase access token>` (see §3).

```swift
public protocol AnyLinkAPI: Sendable {
    func crawl(_ url: URL) -> AsyncThrowingStream<CrawlEvent, Error>                 // POST /api/crawl (NDJSON)
    func checkImportedLinks() -> AsyncThrowingStream<LinkCheckEvent, Error>           // POST /api/import/check (NDJSON)

    // POST /api/v1/actions/<name> [args…], except library
    func library(since: Date?) async throws -> LibrarySnapshot                        // GET /api/v1/library; `since` ignored, always a full snapshot
    func createLink(_ draft: LinkDraft) async throws -> LinkItem                      // createLink [input], see below
    func updateLink(_ id: LinkItem.ID, _ patch: LinkPatch) async throws               // one call per set field, see below
    func bulk(_ action: BulkAction, ids: [LinkItem.ID]) async throws                  // see BulkAction mapping below
    func reorder(_ ids: [LinkItem.ID]) async throws                                   // reorderLinks [ids]
    func reorderCollections(_ ids: [LinkCollection.ID]) async throws                  // reorderCollections [ids]
    func createCollection(name: String, color: String, icon: String?) async throws -> LinkCollection // createCollection [name, color, icon]
    func createFilter(name: String, query: String) async throws -> LinkCollection     // createSmartCollection [query, name]
    func updateCollection(_ id: LinkCollection.ID, name: String) async throws          // renameCollection [id, name]
    func deleteCollection(_ id: LinkCollection.ID) async throws -> [LinkItem.ID]       // deleteCollection [id] → { trashedIds }; 400 for the inbox
    func deleteEmptyCollections() async throws -> [LinkCollection.ID]                  // deleteEmptyCollections [] → deleted ids
    func addHighlight(_ id: LinkItem.ID, quote: String) async throws                   // addHighlight [id, quote] → null; re-sync to get its id
    func setPriceAlert(_ id: LinkItem.ID, threshold: Double, currency: String) async throws // setAlertThreshold [id, threshold, currency]
    func importLinks(_ items: [ImportItem]) async throws -> ImportResult               // importLinks [items] → { links, skipped }
    func groupInbox(_ priorities: GroupingPriorities) async throws -> [GroupedResult]  // groupInbox [{focus, topics, kept, …}] → [{ collection, linkIds, reasoning }]
    func logSignal(_ signal: Signal) async                                              // logSignal [action, { linkId?, linkIds?, collectionId?, payload? }] (never throws)
    func deleteAccount() async throws                                                   // BACKEND: no endpoint yet; Mock only
    func export(format: ExportFormat) async throws -> URL                               // GET /api/v1/export?format=html|json|csv → a temp file; 403 { reason: "pro" } → .proRequired
    func uploadLibrary(_ upload: LibraryUpload) async throws                            // uploadLibrary [{ collections, links }] → { ok, created, merged }; Pro (the upgrade)
    func enrichLink(_ id: LinkItem.ID) async throws -> LinkItem?                        // enrichLink [id] → the link, or null; Pro opens an `aiPending` link
}

public enum BulkAction: Sendable { case move(to: LinkCollection.ID), tag(String), archive, trash, restore, purge }
// move → moveLinks [ids, collectionId] · tag → tagLinks [ids, tag] · archive → archiveLinks [ids]
// trash → deleteLinks [ids] · restore → restoreLinks [ids] · purge → purgeLinks [ids]

public struct LinkPatch: Sendable { var note: String?; var favorite: Bool?; var size: CardSize?; var collectionId: String? }
// note → setNote [id, note] · favorite → setFavorite [id, bool] · size → setLinkSize [id, size]
// collectionId → moveLinks [[id], collectionId]. Editing title/excerpt has no endpoint yet (BACKEND:).

public struct LibrarySnapshot: Sendable, Decodable { let links: [LinkItem]; let trashed: [LinkItem]; let collections: [LinkCollection]; var displayName: String?; var plan: String? }
// plan: "pro" or "free" (src/lib/plan.ts). Missing reads as free (`isPro` is false).
```

**`createLink` input** is built from the crawl result, the same way the web app does it
(`../src/components/add-link-flow.tsx`, `handleSave`): `url` = `canonicalUrl` (or the typed URL if the crawl
failed), plus `domain, title, excerpt, articleText, heroImage, tint, stripe, initial, contentType`
(`"article"` if the crawl failed), `readingTimeMinutes, collectionId, tags, size, product`. A failed crawl still
carries `domain/tint/stripe/initial`. The response is the saved `LinkItem`.

### Crawl stream

```swift
var req = URLRequest(url: base.appending(path: "api/crawl")); req.httpMethod = "POST"
req.setValue("application/json", forHTTPHeaderField: "Content-Type")
req.httpBody = try JSONEncoder().encode(["url": url.absoluteString])
let (bytes, response) = try await session.bytes(for: req)
// 400 → .failed(reason: "invalid-url"). Otherwise, for try await line in bytes.lines → decode CrawlEvent, yield.
// If the stream ends without .preview/.done/.failed → yield .failed(CrawlFailure(reason: "network")).
```

The route can take up to 60 s; use a 70 s timeout. Map `step` events to progress: fetch = 0, parse = 1, tags = 2,
and 3 once `done` arrives.

### Errors

| HTTP | AppError | UI |
|---|---|---|
| no connection | `.offline` | Optimistic change kept and queued; banner "You're offline…" |
| 401 | `.unauthorized` | Refresh the token once, then sign out → Welcome |
| 404 | `.notFound` | Drop the local item, toast `error.generic` |
| 200 `{ "ok": false, "reason": "pro" }` | `.proRequired` | Roll back and open the paywall (`LibraryStore.report` → `onProRequired`, S19). A queued call is dropped, not retried. Never signs out. |
| 403, or 503 `retry`, from `POST /api/v1/billing/apple` | `.server(403)` / `.server(503)` | The purchase stays unfinished and is posted again next launch; the paywall says it couldn't be confirmed yet. Never signs out. |
| 5xx | `.server(code)` | Roll back, toast `error.generic` |

### Images

`heroImage` is either the original site URL or a public WebP. Use one shared `ImageLoader` with a URLCache-backed
memory and disk cache. iOS decodes WebP natively. Downsample to the display size; `AsyncImage` alone isn't enough
for grids. An image's page plays a GIF with `ImageLoader.play`, in the same view as a still, so it's placed and zoomed
like one.

A saved image goes up in base64 inside the request's JSON, and the host answers a request over 4.5 MB with a 413, so
about 3.3 MB of image is the most that fits. `LocalImages.outgoing` sends a bigger one as a still JPEG, for a save
(`createImage`) and for the move at sign-in (`uploadLibrary`) alike. That's a long GIF, nearly always: the file on this
iPhone goes on moving, and the web and other devices show the still.

## 3. Auth

Supabase Auth: Sign in with Apple (native id token + nonce), Google (`ASWebAuthenticationSession`), and email
(one message with a 6-digit code and a magic link to `anylink://auth-callback`). `AuthService` (`AnyLink/App/Auth.swift`,
compiled into the app and the share extension) keeps the session in the shared keychain; `LiveAPI` asks it for a
fresh access token per request. The backend verifies that JWT (`src/lib/db/current-user.ts`) and scopes every query
and write to its user in app code: the server talks to Postgres directly, so RLS doesn't apply to it.

`public.users` gets its row from a trigger on `auth.users` (same id). `deleteAccount` deletes the user, their
library and their stored images (App Store 5.1.1(v)).

**Local library.** Signed out, or signed in on Free, the app keeps a local library (ADR 0002, ADR 0003, D28,
`AppEnvironment.local()`): `LocalAPI` over `LocalStore`, on this iPhone only while iCloud sync is parked, with no account
calls. The server refuses new links and collections from an account without Pro.
`LibraryMode(signedIn:plan:)` picks it. Signing in asks the server for the plan (`AppEnvironment.serverPlan()`): Pro
switches to that account's server library; Free keeps the local one. Moving a local library into the server library
is the upgrade (`LibraryMove`, D29).

**Installs without an account** sign their server calls with Apple's App Attest instead of a session
(`AppAttestClient`, one per process: `AppEnvironment.attest`). It registers one key per install, keeps the key id in
the shared keychain, and signs each call's body. A local library's crawls (`LiveCrawler` with no token) run on that
key's daily cap; `LocalServices` signs the import's link check and grouping the same way. Where the device can't
attest, a crawl goes out signed out and gets the per-IP limit. The contract is in `../../docs/ios/03-api.md`
§ Installs without an account.

## 4. Sync and offline

1. Launch: load SwiftData into the store (instant), then `library(since: lastSync)`. Use full sync until `since`
   exists.
2. Merge by `id`; the server wins, except for fields with a pending local mutation (an `outbox` queue).
3. `Outbox`: SwiftData table of `{id, kind, payload, createdAt, attempts}`. It drains in order on reachability, on
   app active and after each intent. Retries back off exponentially up to 5 times, then surface a toast.
4. Pull to refresh = sync now. Use `BGAppRefreshTask` later (P2).
5. Spotlight: after each sync, index the changed links (`07-ios-native.md`).

## 5. MockAPI and fixtures

- `Fixtures` loads `docs/fixtures/library.json` (copied into the module's resources) and the
  `crawl-success.ndjson`, `crawl-excerpt-only.ndjson` and `crawl-failed.ndjson` streams.
- MockAPI behaviour:
  - Keeps an in-memory copy and mutates it on calls.
  - Adds 150–400 ms latency (0 in previews).
  - `crawl` picks a stream by URL:
    - a host containing `blocked` → excerpt-only;
    - a host containing `dead` or `404` → failed;
    - otherwise success, with the domain and title rewritten from the URL.
    It replays events with the recorded delays.
  - `failNext(_ error: AppError)` makes the next call fail, for tests.
- Each NDJSON fixture line carries a `_delayMs` field (the wait before that event). MockAPI sleeps for it and ignores the field when decoding.
- `AppEnvironment.mock()` is used by previews, by UI tests (`-ui-testing`) and by DEBUG builds when
  `ANYLINK_API_BASE` is unset.

## 6. Configuration

`Config.xcconfig` (not committed; `Config.example.xcconfig` is committed):

```
ANYLINK_API_BASE = https:/$()/www.anylink.space
SUPABASE_URL = https:/$()/xxxx.supabase.co
SUPABASE_ANON_KEY = …
APP_ATTEST_DEV_SECRET =
```

These are exposed through Info.plist keys and read by `AppConfig`. A missing value in DEBUG means MockAPI. In
Release it is a fatal configuration error.

`APP_ATTEST_DEV_SECRET` is for DEBUG builds on the simulator, which can't use App Attest: they send it instead of an
assertion. Only a server with the same `APP_ATTEST_DEV_SECRET`, at least 32 characters long, accepts it, and Vercel's
production deployment never does. Release builds blank it.

## 7. Backend gaps: what the app does meanwhile

| Gap (spec §7 / §6.2) | iOS behaviour now | Needed from backend |
|---|---|---|
| Edit title/excerpt, `library(since:)` | Not editable; full snapshot on each sync | An update action; a `since` filter |
| Save mid-crawl / share-extension save before enrichment | App keeps the stream alive and PATCHes on `done` | Server-side enrichment job keyed by link id |
| Enrichment of imported links | "Plain" cards with HeroFallback, no excerpt | Backfill job |
| Price-drop push | No toggle; an "Under your price" badge shows in the app instead | Compare and send APNs; device-token endpoint |
| "% since saved" | Computed from `priceHistory.first` vs last | — (fine) |
| Unarchive | Archived filter is read-only | `bulk(restoreArchive)` |
| Delete/annotate highlights | Add only | Endpoints |
| Triage suggestions | Local tag-overlap heuristic | Per-link suggested collection |
| Delete account | Button calls Mock | `DELETE /api/account` |
| Video duration (B tiles show "▶ 48:12") | Show "▶ Video" | `durationSeconds` on video crawl results (YouTube/Vimeo JSON-LD has it) |
