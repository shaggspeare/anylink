import Testing
import Foundation
import Models
import Fixtures
import Networking
@testable import Store

/// Ported from the web app's src/lib/import/parse.test.ts, plus the Fixtures samples.
@Suite struct ImportParsersTests {
    static let bookmarks = """
    <!DOCTYPE NETSCAPE-Bookmark-file-1>
    <META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
    <TITLE>Bookmarks</TITLE>
    <H1>Bookmarks</H1>
    <DL><p>
        <DT><H3 ADD_DATE="1700000000" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>
        <DL><p>
            <DT><A HREF="https://rust-lang.org/" ADD_DATE="1700000000">Rust &amp; friends</A>
            <DT><H3>Reading</H3>
            <DL><p>
                <DT><A HREF="https://example.com/borrow-checker">Borrow checker</A>
                <DT><A HREF="javascript:void(0)">A bookmarklet</A>
                <DT><A HREF="https://rust-lang.org/">Rust again</A>
            </DL><p>
            <DT><A HREF="https://example.com/after-folder">Back out one level</A>
        </DL><p>
        <DT><A HREF="https://example.com/root">Root level</A>
    </DL><p>
    """

    static let telegram = """
    {"name":"Saved Messages","type":"saved_messages","messages":[
     {"id":1,"type":"message","date":"2026-01-04T10:00:00","text_entities":[{"type":"plain","text":"read this about rust macros "},{"type":"link","text":"https://example.com/macros"}]},
     {"id":2,"type":"message","date":"2026-01-05T10:00:00","text_entities":[{"type":"plain","text":"groceries"}]},
     {"id":3,"type":"message","date":"2026-01-06T10:00:00","text_entities":[{"type":"text_link","text":"this post","href":"https://example.com/post"}]},
     {"id":4,"type":"message","date":"2026-01-07T10:00:00","text_entities":[{"type":"link","text":"https://example.com/macros"}]}
    ]}
    """

    @Test func bookmarksFolderTrailEntitiesDedupe() {
        let links = ImportParsers.bookmarks(Self.bookmarks)
        #expect(links.map(\.url) == ["https://rust-lang.org/", "https://example.com/borrow-checker", "https://example.com/after-folder", "https://example.com/root"])
        #expect(links.map(\.title) == ["Rust & friends", "Borrow checker", "Back out one level", "Root level"])
        #expect(links.map(\.meta.folder) == ["Bookmarks bar", "Bookmarks bar / Reading", "Bookmarks bar", nil])
        #expect(links[0].source == "chrome")
        #expect(links[0].meta.savedAt == "2023-11-14T22:13:20.000Z")
    }

    @Test func titlelessAnchorGetsATitle() {
        let links = ImportParsers.bookmarks(#"<DL><DT><A HREF="https://example.com/some-post"></A></DL>"#)
        #expect(links.first?.title == "Some post")
    }

    @Test func telegramEntitiesContextDedupe() throws {
        let links = try ImportParsers.telegram(Data(Self.telegram.utf8))
        #expect(links.map(\.url) == ["https://example.com/macros", "https://example.com/post"])
        #expect(links[0].title == "read this about rust macros")
        #expect(links[0].meta.context == "read this about rust macros")
        #expect(links[0].source == "telegram")
        #expect(links[0].meta.savedAt?.hasSuffix(".000Z") == true)
        #expect(links[1].title == "this post")
    }

    @Test func telegramFullExportReadsOnlySavedMessages() throws {
        let json = #"{"chats":{"list":[{"type":"private_supergroup","messages":[{"text_entities":[{"type":"link","text":"https://example.com/other-chat"}]}]},{"type":"saved_messages","messages":[{"text_entities":[{"type":"link","text":"https://example.com/saved"}]}]}]}}"#
        #expect(try ImportParsers.telegram(Data(json.utf8)).map(\.url) == ["https://example.com/saved"])
    }

    @Test func mergeFirstWins() throws {
        let merged = ImportParsers.merge([ImportParsers.bookmarks(Self.bookmarks), try ImportParsers.telegram(Data(Self.telegram.utf8))])
        let rust = merged.filter { $0.url == "https://rust-lang.org/" }
        #expect(rust.count == 1 && rust[0].source == "chrome")
        #expect(merged.count == 6)
    }

    @Test func dispatchAndErrors() throws {
        #expect(try ImportParsers.parse(fileName: "result.json", data: Data(Self.telegram.utf8))[0].source == "telegram")
        #expect(try ImportParsers.parse(fileName: "bookmarks_9_18_26.html", data: Data(Self.bookmarks.utf8))[0].source == "chrome")
        #expect(throws: ImportParsers.Failure.unreadable) { try ImportParsers.parse(fileName: "x.json", data: Data("PK\u{3}\u{4}zip".utf8)) }
        #expect(throws: ImportParsers.Failure.unreadable) { try ImportParsers.parse(fileName: "x.html", data: Data("PK\u{3}\u{4}zip".utf8)) }
        #expect(throws: ImportParsers.Failure.empty) { try ImportParsers.parse(fileName: "x.html", data: Data("<DL></DL>".utf8)) }
    }

    static let whatsAppIOS = "\u{200E}[15/03/2024, 14:23:05] Ann: Messages and calls are end-to-end encrypted.\n"
        + "[15/03/2024, 14:24:10] Ann: Rust macros guide https://example.com/macros.\nand a second line\n"
        + "[16/03/2024, 9:01:00] Ben: \u{200E}<attached: 00000012-PHOTO-2024-03-16.jpg>\n"
        + "[16/03/2024, 9:02:00] Ben: www.example.com/kitchen, (also https://example.com/macros)"

    static func local(_ y: Int, _ mo: Int, _ d: Int, _ h: Int, _ mi: Int, _ s: Int = 0) -> String? {
        Calendar(identifier: .gregorian).date(from: DateComponents(year: y, month: mo, day: d, hour: h, minute: mi, second: s))?
            .formatted(ImportParsers.isoMillis)
    }

    @Test func whatsAppIPhoneTranscript() {
        let links = ImportParsers.whatsApp(Self.whatsAppIOS)
        #expect(links.map(\.url) == ["https://example.com/macros", "https://www.example.com/kitchen"])
        #expect(links[0].source == "whatsapp")
        #expect(links[0].title == "Rust macros guide")
        #expect(links[0].meta.context == "Rust macros guide . and a second line")
        #expect(links[0].meta.savedAt == Self.local(2024, 3, 15, 14, 24, 10))
    }

    @Test func whatsAppAndroidMonthFirst12Hour() {
        let links = ImportParsers.whatsApp("3/15/24, 2:23\u{202F}PM - Ann: https://example.com/a\n3/16/24, 12:05 AM - Ann: https://example.com/b")
        #expect(links.map(\.meta.savedAt) == [Self.local(2024, 3, 15, 14, 23), Self.local(2024, 3, 16, 0, 5)])
    }

    @Test func plainTextHTTPAndWWWOnly() {
        let links = ImportParsers.plainText("Reading list:\nhttps://example.com/one great read\n\nsee www.example.com/two in notes.txt")
        #expect(links.map(\.url) == ["https://example.com/one", "https://www.example.com/two"])
        #expect(links.map(\.title) == ["great read", "see in notes"])
        #expect(links.allSatisfy { $0.source == "text" })
    }

    /// A real zip, built with the system's own `zip` so the reader is checked against what Apple tools write.
    static func zip(_ entries: [String: String]) throws -> Data {
        let dir = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        for (name, text) in entries {
            let url = dir.appending(path: name)
            try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
            try Data(text.utf8).write(to: url)
        }
        let out = dir.appending(path: "out.zip")
        let zip = Process()
        zip.executableURL = URL(filePath: "/usr/bin/zip")
        zip.currentDirectoryURL = dir
        zip.arguments = ["-qr", "out.zip"] + entries.keys
        try zip.run()
        zip.waitUntilExit()
        return try Data(contentsOf: out)
    }

    #if os(macOS)
    @Test func zipSafariExportReadsBookmarksOnly() throws {
        let data = try Self.zip(["Bookmarks.html": Self.bookmarks, "History.json": "{}", "__MACOSX/._Bookmarks.html": "x"])
        let links = try ImportParsers.parse(fileName: "Safari Export 2026-01-13.zip", data: data)
        #expect(links.count == 4 && links[0].source == "safari")
    }

    @Test func zipWhatsAppExport() throws {
        let links = try ImportParsers.parse(fileName: "WhatsApp Chat - Ann.zip", data: try Self.zip(["_chat.txt": Self.whatsAppIOS]))
        #expect(links.count == 2 && links[0].source == "whatsapp")
    }
    #endif

    @Test func txtDispatch() throws {
        #expect(try ImportParsers.parse(fileName: "notes.txt", data: Data(Self.whatsAppIOS.utf8))[0].source == "whatsapp")
        #expect(try ImportParsers.parse(fileName: "notes.txt", data: Data("https://example.com/x".utf8))[0].source == "text")
    }

    @Test func titleFromURL() {
        #expect(ImportParsers.titleFromURL("https://www.example.com/2026/09/designing-tab-bars.html") == "Designing tab bars")
        #expect(ImportParsers.titleFromURL("https://example.com/p123456") == "example.com")
        #expect(ImportParsers.titleFromURL("https://example.com/") == "example.com")
    }
}

@Suite struct ImportSampleTests {
    @Test func chromeSampleCounts() throws {
        let links = try ImportParsers.parse(fileName: "sample-bookmarks.html", data: Fixtures.sample("sample-bookmarks.html"))
        #expect(links.count == 25)
        #expect(links.filter { $0.meta.folder == "Bookmarks bar / Rust" }.count == 7)
        #expect(links.filter { $0.meta.folder == nil }.count == 4)
        #expect(links.allSatisfy { $0.meta.savedAt != nil })
    }

    @Test func telegramSampleCounts() throws {
        let links = try ImportParsers.parse(fileName: "result.json", data: Fixtures.sample("sample-telegram.json"))
        #expect(links.count == 11)
        #expect(links.filter { $0.meta.context == "apartment ideas" }.count == 2)
        #expect(links.first { $0.url.contains("dead-shop") }?.meta.context == nil)
    }

    @Test func mergedSamplesDedupe() throws {
        let a = try ImportParsers.parse(fileName: "b.html", data: Fixtures.sample("sample-bookmarks.html"))
        let b = try ImportParsers.parse(fileName: "result.json", data: Fixtures.sample("sample-telegram.json"))
        #expect(ImportParsers.merge([a, b]).count == 25 + 11 - 2)   // smashing + miso salmon appear in both
    }
}

@MainActor
@Suite struct OnboardingModelTests {
    let store = LibraryStore(api: MockAPI.fixtures(latency: false), snapshot: Fixtures.library)

    func loaded() -> OnboardingModel {
        let m = OnboardingModel(store: store)
        m.load(Fixtures.sample("sample-bookmarks.html"), named: "bookmarks.html", as: .bookmarks)
        m.load(Fixtures.sample("sample-telegram.json"), named: "result.json", as: .telegram)
        return m
    }

    @Test func importCountsAndErrors() {
        let m = loaded()
        #expect(m.merged.count == 34)
        m.load(Data("<DL></DL>".utf8), named: "x.html", as: .bookmarks)
        #expect(m.fileErrors[.bookmarks] == "No links in that file. Check it's the export the steps above make.")
        m.load(Data("PK\u{3}".utf8), named: "x.json", as: .telegram)
        #expect(m.fileErrors[.telegram] == "Couldn't read that file. Pick the export itself — the zip, HTML, CSV, result.json or .txt the steps make.")
        m.loadText("no links here")
        #expect(m.fileErrors[.text] != nil && m.files[.text] == nil)
        m.loadText("https://example.com/pasted-thing")
        #expect(m.files[.text]?.items.count == 1 && m.merged.count == 35)
    }

    @Test func wholeFlowOnMock() async {
        let m = loaded()
        let before = store.live.count
        await m.runImport()
        #expect(m.step == .clean)
        #expect(store.live.count > before + 30)
        await m.runCheck()
        #expect(m.checkDone && m.checked == m.total && m.total > 0)
        #expect(m.links(in: .gone).contains { $0.url.contains("dead-") || $0.url.contains("gone-") })
        #expect(m.links(in: .parked).contains { $0.url.contains("parked") })
        m.trashSelectedAndContinue()
        #expect(m.step == .keepOrBin)
        #expect(m.sample.count == 8)
        #expect(Set(m.sample.map(\.domain)).count == 8)   // sampled across domains
        for (i, l) in m.sample.enumerated() { if i.isMultiple(of: 3) { m.bin(l) } else { m.keep(l) } }
        #expect(m.step == .focus)
        #expect(!m.suggestionChips.isEmpty)
        m.pick(m.suggestionChips[0])
        await m.buildCollections()
        #expect(m.step == .result)
        #expect(!m.results.isEmpty)
        let first = m.results[0]
        m.toggleBin(first.collection.id)
        #expect(m.linksBackToUnsorted == first.linkIds.count)
        m.finish()
        #expect(store.collection(first.collection.id) == nil)
        #expect(first.linkIds.allSatisfy { store.link($0)?.collectionId == store.inboxID })
    }

    @Test func importFailureCopy() async {
        let api = MockAPI.fixtures(latency: false)
        let s = LibraryStore(api: api, snapshot: Fixtures.library)
        let m = OnboardingModel(store: s)
        m.load(Fixtures.sample("sample-telegram.json"), named: "result.json", as: .telegram)
        await api.failNext(.server(500))
        await m.runImport()
        #expect(m.step == .importFiles)
        #expect(m.importError == "The import didn't go through. Nothing was saved — try again.")
    }
}

@Suite struct MockCheckTests {
    @Test func replays1284LinksInAboutThreeSeconds() async throws {
        let api = MockAPI(links: [], trashed: [], collections: [LinkCollection(id: "unsorted", name: "Unsorted", color: "#9AA3AD", isInbox: true)], latency: true)
        let items = (0..<1284).map { ImportItem(url: "https://site\($0 % 40).example.com/p/\($0)", title: "Link \($0)", source: "chrome", meta: ImportMeta(folder: "Bar")) }
        _ = try await api.importLinks(items)
        let start = ContinuousClock.now
        var checked = 0
        var remaining = 1
        while remaining > 0 {
            for try await e in await api.checkImportedLinks() {
                if e.type == "done" { checked += e.checked ?? 0; remaining = e.remaining ?? 0 }
            }
        }
        let elapsed = ContinuousClock.now - start
        #expect(checked == 1284)
        #expect(elapsed < .seconds(5))   // spec: ~3 s
    }

    static let raindrop = "id,title,note,excerpt,url,folder,tags,created,cover,highlights,favorite\r\n"
        + "1,\"Borrow checker, explained\",\"Read \"\"twice\"\"\nbefore Monday\",,https://example.com/borrow,Dev / Rust,\"rust, memory\",2024-01-05T10:20:30.000Z,,,false\r\n"
        + "2,Loose one,,,https://example.com/loose,Unsorted,,2024-01-06T00:00:00.000Z,,,false\r\n"
        + "3,Again,,,https://example.com/loose,Unsorted,,,,,false\r\n"

    @Test func raindropCSVKeepsFolderTagsNoteAndDate() {
        #expect(ImportParsers.csv(Self.raindrop) == [
            ImportItem(url: "https://example.com/borrow", title: "Borrow checker, explained", source: "readlater",
                       meta: ImportMeta(folder: "Dev / Rust", savedAt: "2024-01-05T10:20:30.000Z"),
                       tags: ["rust", "memory"], note: "Read \"twice\"\nbefore Monday"),
            ImportItem(url: "https://example.com/loose", title: "Loose one", source: "readlater",
                       meta: ImportMeta(savedAt: "2024-01-06T00:00:00.000Z")),
        ])
    }

    @Test func pocketCSVSplitsTagsOnPipes() throws {
        let csv = "title,url,time_added,tags,status\nhttps://example.com/some-post,https://example.com/some-post,1700000000,food|slow, later,unread"
        let link = try #require(try ImportParsers.parse(fileName: "part_000000.csv", data: Data(csv.utf8)).first)
        #expect(link.title == "Some post")
        #expect(link.meta.savedAt == "2023-11-14T22:13:20.000Z")
        #expect(link.tags == ["food", "slow"])
    }

    @Test func passwordExportsAreNeverRead() {
        #expect(ImportParsers.csv("Title,URL,Username,Password,Notes,Tags\nBank,https://bank.example,me,hunter2,,x").isEmpty)
        #expect(ImportParsers.csv("name,url\nA,https://example.com").isEmpty)
        #expect(ImportParsers.csv("").isEmpty)
    }

    @Test func bookmarkTagsNoteAndPocketDate() throws {
        let html = """
        <title>Raindrop.io Bookmarks</title><DL><p>
        <DT><A HREF="https://example.com/a" ADD_DATE="1700000000" TAGS="r&amp;d,to read">A</A>
        <DD>Ask Ann about this
        <DT><A HREF="https://example.com/b" time_added="1700000000" tags="">B</A>
        </DL>
        """
        let links = try ImportParsers.parse(fileName: "export.html", data: Data(html.utf8))
        #expect(links.map(\.source) == ["readlater", "readlater"])
        #expect(links.map(\.tags) == [["r&d", "to read"], nil])
        #expect(links.map(\.note) == ["Ask Ann about this", nil])
        #expect(links.map(\.meta.savedAt) == ["2023-11-14T22:13:20.000Z", "2023-11-14T22:13:20.000Z"])

        let saved = LibraryRules.imported(links, existing: [], inbox: "unsorted")
        #expect(saved[0].tags == ["r&d", "to read"] && saved[0].note == "Ask Ann about this")
    }
}
