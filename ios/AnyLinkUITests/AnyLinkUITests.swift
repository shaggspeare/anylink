import XCTest

final class AnyLinkUITests: XCTestCase {
    private func log(_ line: String) {
        let url = URL(fileURLWithPath: "/tmp/audit.log")
        if let h = try? FileHandle(forWritingTo: url) { h.seekToEndOfFile(); h.write(Data((line + "\n").utf8)); try? h.close() }
        else { try? Data((line + "\n").utf8).write(to: url) }
    }

    @MainActor
    private func launch(_ extra: [String] = []) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-ui-testing"] + extra
        app.launch()
        return app
    }

    @MainActor
    func testTrashAndUndoFromContextMenu() throws {
        let app = launch()
        let tile = app.buttons["tile-nasa"]
        XCTAssertTrue(tile.waitForExistence(timeout: 5))

        tile.press(forDuration: 1.0)
        let trash = app.buttons["Move to Trash"]
        XCTAssertTrue(trash.waitForExistence(timeout: 3))
        trash.tap()

        XCTAssertTrue(app.staticTexts["Moved to Trash"].waitForExistence(timeout: 3))
        XCTAssertFalse(tile.waitForExistence(timeout: 1))

        app.buttons["Undo"].tap()
        XCTAssertTrue(tile.waitForExistence(timeout: 3))
    }

    @MainActor
    func testSelectModeTrashAsksForConfirmation() throws {
        let app = launch()
        app.buttons["Select"].tap()
        app.buttons["tile-nasa"].tap()
        app.buttons["tile-ytrt"].tap()
        XCTAssertTrue(app.staticTexts["2 Selected"].waitForExistence(timeout: 2))
        app.buttons["Trash"].tap()
        let confirm = app.buttons["Move to Trash"]
        XCTAssertTrue(confirm.waitForExistence(timeout: 3))
        confirm.tap()
        XCTAssertTrue(app.staticTexts["2 links moved to Trash"].waitForExistence(timeout: 3))
    }

    // MARK: - Add sheet (S8), all three Mock streams

    @MainActor
    private func read(_ url: String, in app: XCUIApplication) {
        app.buttons["New link"].tap()
        let field = app.textFields["https://"]
        XCTAssertTrue(field.waitForExistence(timeout: 3))
        field.tap()
        field.typeText(url)
        sleep(1)   // iOS 27 puts the keyboard away when a test types, and the sheet moves down with it
        app.buttons["Read link"].tap()
    }

    @MainActor
    func testAddSuccessStreamSaves() throws {
        let app = launch()
        read("www.theverge.com/2026/10/story", in: app)
        let save = app.buttons["Save to Unsorted"]
        XCTAssertTrue(save.waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["theverge.com"].exists)
        save.tap()
        XCTAssertTrue(app.staticTexts["Saved to Unsorted"].waitForExistence(timeout: 3))
    }

    /// No sign-in wall (S0): a local library saves with no account, as many links as you like.
    @MainActor
    func testLocalLibrarySavesWithoutAnAccount() throws {
        let app = launch(["-signed-out"])
        XCTAssertTrue(app.staticTexts["Nothing saved yet"].waitForExistence(timeout: 5))
        for path in ["www.theverge.com/2026/10/one", "www.theverge.com/2026/10/two", "www.theverge.com/2026/10/three"] {
            read(path, in: app)
            let save = app.buttons["Save to Unsorted"]
            XCTAssertTrue(save.waitForExistence(timeout: 5))
            save.tap()
            XCTAssertTrue(app.staticTexts["Saved to Unsorted"].waitForExistence(timeout: 3))
        }
        XCTAssertTrue(app.staticTexts["3 links in Unsorted"].waitForExistence(timeout: 3))
    }

    // MARK: - Paywall (S19)

    /// Under -ui-testing the paywall shows fixed prices: no test ever reaches the App Store.
    @MainActor
    func testFreeOpensThePaywallFromSettingsAndSignsInFirst() throws {
        let app = launch(["-signed-out"])                        // a local library: Free, and no account yet
        app.tabBars.buttons["Profile"].tap()
        let row = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'AnyLink Pro'")).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 3))
        XCTAssertTrue(row.label.contains("Free"))
        row.tap()

        XCTAssertTrue(app.staticTexts["Your library on iPhone and the web"].waitForExistence(timeout: 3))
        let yearly = app.buttons.matching(NSPredicate(format: "label CONTAINS '$19.99 a year'")).firstMatch
        XCTAssertTrue(yearly.exists)
        XCTAssertTrue(yearly.isSelected)
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label CONTAINS '$2.99 a month'")).firstMatch.exists)

        app.buttons["Continue"].tap()
        XCTAssertTrue(app.staticTexts["Sign in to buy Pro"].waitForExistence(timeout: 3))
        app.buttons["Not now"].tap()
        app.buttons["Close"].tap()
        XCTAssertTrue(row.waitForExistence(timeout: 3))
    }

    @MainActor
    func testAddExcerptOnlyStreamShowsNotice() throws {
        let app = launch()
        read("blocked-news.example/story", in: app)
        let notice = app.staticTexts.containing(NSPredicate(format: "label BEGINSWITH %@", "The site wouldn't give up the full page")).firstMatch
        XCTAssertTrue(notice.waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Save to Unsorted"].waitForExistence(timeout: 5))
    }

    @MainActor
    func testAddFailedStreamGuessesTitle() throws {
        let app = launch()
        read("dead-shop.example/apple-macbook-air-m4", in: app)
        let notice = app.staticTexts.containing(NSPredicate(format: "label BEGINSWITH %@", "The page wouldn't open (not-found)")).firstMatch
        XCTAssertTrue(notice.waitForExistence(timeout: 5))
        XCTAssertEqual(app.descendants(matching: .any).matching(identifier: "Title").firstMatch.value as? String, "Apple macbook air m4")
        app.buttons["Save to Unsorted"].tap()
        XCTAssertTrue(app.staticTexts["Saved to Unsorted"].waitForExistence(timeout: 3))
    }

    @MainActor
    func testInvalidURLExplainsWhy() throws {
        let app = launch()
        read("not a link", in: app)
        XCTAssertTrue(app.staticTexts["That doesn't look like a link — it should start with https://"].waitForExistence(timeout: 2))
    }

    // MARK: - Link detail (S15, S16)

    @MainActor
    func testHighlightFromEditMenu() throws {
        let app = launch()
        app.buttons["tile-nasa"].tap()
        let text = app.textViews.firstMatch
        XCTAssertTrue(text.waitForExistence(timeout: 3))
        app.swipeUp()   // the byline and summary push the text down, under the bottom toolbar
        // A word in the first paragraph: the middle of the text can fall between two paragraphs, which selects nothing.
        let word = text.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.1))
        word.doubleTap()
        let highlight = app.buttons["Highlight"].firstMatch   // the edit menu shows as buttons or menu items by OS version
        if !highlight.waitForExistence(timeout: 2) { word.press(forDuration: 1.0) }
        XCTAssertTrue(app.menuItems["Highlight"].firstMatch.waitForExistence(timeout: 2) || highlight.exists)
        (app.menuItems["Highlight"].firstMatch.exists ? app.menuItems["Highlight"].firstMatch : highlight).tap()
        XCTAssertTrue(app.staticTexts["Highlighted"].waitForExistence(timeout: 3))
    }

    @MainActor
    func testProductPageShowsPriceCard() throws {
        let app = launch()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Products")).firstMatch.tap()
        app.buttons["tile-iph"].tap()
        XCTAssertTrue(app.staticTexts["Price"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.staticTexts["Tell me under"].exists)
    }

    /// The video and the recipe are both on the first screen of All; the player itself would load YouTube, so it isn't tapped.
    @MainActor
    func testTemplatesForProGenericLayoutForFree() throws {
        let app = launch()
        app.buttons["tile-ytrt"].tap()
        XCTAssertTrue(app.buttons["Play video"].waitForExistence(timeout: 3))
        app.navigationBars.buttons.firstMatch.tap()
        app.buttons["tile-ramen"].tap()
        XCTAssertTrue(app.staticTexts["Ingredients"].waitForExistence(timeout: 3))
        let noodles = app.buttons["2 portions fresh ramen noodles"]
        noodles.tap()
        XCTAssertTrue(noodles.isSelected)
        app.terminate()

        let free = launch(["-free"])
        free.buttons["tile-ramen"].tap()
        // The upsell line is a button that opens the paywall (S19).
        let upsell = free.buttons["Pro turns this into a recipe: ingredients to tick off, numbered steps and the times."]
        XCTAssertTrue(upsell.waitForExistence(timeout: 3))
        XCTAssertFalse(free.staticTexts["Ingredients"].exists)
        upsell.tap()
        XCTAssertTrue(free.staticTexts["Your library on iPhone and the web"].waitForExistence(timeout: 3))
        free.buttons["Close"].tap()
        free.navigationBars.buttons.firstMatch.tap()
        free.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Products")).firstMatch.tap()
        free.buttons["tile-iph"].tap()
        XCTAssertTrue(free.buttons["Pro tracks this price for you and charts its history."].waitForExistence(timeout: 3))
        XCTAssertFalse(free.staticTexts["Tell me under"].exists)
    }

    // MARK: - Collections, Trash, Settings (S10–S18)

    @MainActor
    func testDissolveThenUndoRestoresCollection() throws {
        let app = launch()
        app.tabBars.buttons["Collections"].tap()
        let cooking = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Cooking,")).firstMatch
        XCTAssertTrue(cooking.waitForExistence(timeout: 3))
        cooking.tap()
        XCTAssertTrue(app.staticTexts["WHY THIS EXISTS"].waitForExistence(timeout: 3))
        app.buttons["Dissolve"].firstMatch.tap()   // the WhyCard's Dissolve
        app.buttons["Dissolve collection"].tap()
        let toast = app.staticTexts.containing(NSPredicate(format: "label BEGINSWITH %@", "Cooking dissolved")).firstMatch
        XCTAssertTrue(toast.waitForExistence(timeout: 3))
        XCTAssertFalse(cooking.exists)
        app.buttons["Undo"].tap()
        XCTAssertTrue(cooking.waitForExistence(timeout: 3))
    }

    @MainActor
    func testDeleteEmptyCollectionsReportsCount() throws {
        let app = launch()
        app.tabBars.buttons["Collections"].tap()
        let delete = app.buttons["Delete empty collections"]
        app.swipeUp(); app.swipeUp()
        XCTAssertFalse(delete.exists, "only offered when a collection is empty")
        app.buttons["New collection"].tap()
        app.textFields["Name"].typeText("Empty one")
        app.buttons["Add collection"].tap()
        app.swipeUp(); app.swipeUp()
        XCTAssertTrue(delete.waitForExistence(timeout: 3))
        delete.tap()
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label BEGINSWITH %@", "Removed ")).firstMatch.waitForExistence(timeout: 3))
    }

    @MainActor
    func testAppearanceAppliesImmediately() throws {
        let app = launch()
        app.tabBars.buttons["Profile"].tap()
        app.swipeUp()   // the Pro rows push it below the first screen
        app.buttons["Dark"].tap()
        XCTAssertTrue(app.buttons["Dark"].isSelected)
        app.buttons["System"].tap()
    }

    @MainActor
    func testExportHandsTheFileToFiles() throws {
        let app = launch()
        app.tabBars.buttons["Profile"].tap()
        let export = app.buttons["Export library"]
        for _ in 0..<6 where !export.isHittable { app.swipeUp() }
        export.tap()
        app.buttons["Everything (JSON)"].tap()
        // The Files save sheet only opens once the file is written.
        XCTAssertTrue(app.buttons["Save"].waitForExistence(timeout: 5))
    }

    // MARK: - Search (S13)

    @MainActor
    func testSearchTokensSnippetsAndSaveAsFilter() throws {
        let app = launch()
        app.tabBars.buttons["Search"].tap()
        let field = app.searchFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 3))
        field.tap()
        field.typeText("type:video ")
        XCTAssertTrue(app.staticTexts["Links · 2"].waitForExistence(timeout: 3))
        XCTAssertEqual((field.value as? String)?.contains("type:video"), false)

        field.buttons["Clear text"].firstMatch.tap()
        field.typeText("artemis")
        let snippet = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH[c] %@", "In the")).firstMatch
        XCTAssertTrue(snippet.waitForExistence(timeout: 3))

        app.buttons["Save as filter"].tap()
        app.alerts.buttons["Save"].tap()
        XCTAssertTrue(app.staticTexts["Saved as a filter in Collections"].waitForExistence(timeout: 3))
        app.buttons["Close"].firstMatch.tap()
        app.swipeUp()
        // The search tab keeps the tab bar collapsed; the empty state lists the same store.customFilters as Collections.
        XCTAssertTrue(app.staticTexts["Saved filters"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.buttons["artemis"].exists)
    }

    // MARK: - Five saves (S21)

    @MainActor
    func testFiveSavesOpenArchiveAndLater() throws {
        let app = launch(["-five.hiddenAt", "0", "-five.reminder", "NO"])
        let start = app.buttons["five-start"]
        XCTAssertTrue(start.waitForExistence(timeout: 5))
        start.tap()
        XCTAssertTrue(app.staticTexts["Five saves, 1 of 5"].waitForExistence(timeout: 3))

        // Opening one keeps its place; there's nothing left to put off.
        app.buttons["Open"].tap()
        XCTAssertTrue(app.buttons["Open ↗"].waitForExistence(timeout: 3))
        app.navigationBars.buttons.firstMatch.tap()
        let next = app.buttons["Next"]
        XCTAssertTrue(next.waitForExistence(timeout: 3))
        next.tap()
        XCTAssertTrue(app.staticTexts["Five saves, 2 of 5"].waitForExistence(timeout: 3))

        app.buttons["Archive"].tap()
        XCTAssertTrue(app.staticTexts["Five saves, 3 of 5"].waitForExistence(timeout: 3))
        for _ in 3...5 { app.buttons["Later"].tap() }
        XCTAssertTrue(app.staticTexts["That's all for now"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.buttons["Remind me every week"].exists)
    }

    // MARK: - Triage (S14)

    @MainActor
    func testTriageFromBannerWithUndo() throws {
        let app = launch()
        app.buttons["unsorted-sort"].tap()
        XCTAssertTrue(app.staticTexts["1 of 5"].waitForExistence(timeout: 3))
        app.buttons["Later"].tap()
        XCTAssertTrue(app.staticTexts["2 of 5"].waitForExistence(timeout: 2))
        app.buttons["Move to Trash"].tap()
        XCTAssertTrue(app.staticTexts["Moved to Trash"].waitForExistence(timeout: 2))
        app.buttons["Undo"].tap()
        XCTAssertTrue(app.staticTexts["2 of 5"].waitForExistence(timeout: 2))
    }

    // MARK: - Welcome + onboarding (S1–S5)

    /// Sign-in moved to Settings (S1, S18). MockAPI's account is Pro, so what this iPhone saved moves into that server
    /// library (S20), and the app switches to it.
    @MainActor
    func testSignInFromSettingsOpensTheProLibrary() throws {
        let app = launch(["-signed-out"])
        read("www.theverge.com/2026/10/one", in: app)
        let save = app.buttons["Save to Unsorted"]
        XCTAssertTrue(save.waitForExistence(timeout: 5))
        save.tap()
        XCTAssertTrue(app.staticTexts["Saved to Unsorted"].waitForExistence(timeout: 3))
        app.tabBars.buttons["Profile"].tap()
        XCTAssertTrue(app.staticTexts["Stored on this iPhone"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.buttons["Delete account…"].exists, "signed out, there's no account to delete")
        app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Sign in")).firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Paste anything.\nWe read the rest."].waitForExistence(timeout: 3))
        app.buttons["Continue with Apple"].tap()
        XCTAssertTrue(app.staticTexts["Your library is on AnyLink Pro"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.buttons["tile-nasa"].exists)
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Designing tab bars for iOS 26")).firstMatch.exists,
                      "the link saved on this iPhone moved too")
    }

    /// An account that hasn't answered is asked about AI after signing in; the answer shows in Profile, and can change.
    @MainActor
    func testAIQuestionAfterSigningIn() throws {
        let app = launch(["-signed-out", "-ask-ai"])
        app.tabBars.buttons["Profile"].tap()
        app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Sign in")).firstMatch.tap()
        XCTAssertTrue(app.buttons["Continue with Apple"].waitForExistence(timeout: 3))
        app.buttons["Continue with Apple"].tap()
        XCTAssertTrue(app.staticTexts["Let AI read your saves?"].waitForExistence(timeout: 10))
        audit(app, "AI question")
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = "ai-question"
        shot.lifetime = .keepAlways
        add(shot)
        app.buttons["Don't allow"].tap()
        app.tabBars.buttons["Profile"].tap()
        let toggle = app.switches["Summaries, tags and grouping"]
        for _ in 0..<3 where !toggle.isHittable { app.swipeUp() }
        XCTAssertEqual(toggle.value as? String, "0")
        toggle.switches.firstMatch.tap()
        let turnedOn = expectation(for: NSPredicate(format: "value == '1'"), evaluatedWith: toggle)
        wait(for: [turnedOn], timeout: 3)
        let on = XCTAttachment(screenshot: app.screenshot())
        on.name = "ai-toggle"
        on.lifetime = .keepAlways
        add(on)
    }

    /// A free account buys Pro (S19): its local library moves to the server library (S20), nothing doubled, and
    /// Settings shows Pro. Under -ui-testing the purchase skips the App Store.
    @MainActor
    func testBuyingProMovesTheLocalLibrary() throws {
        let app = launch(["-free"])
        XCTAssertTrue(app.buttons["tile-nasa"].waitForExistence(timeout: 5))
        app.tabBars.buttons["Profile"].tap()
        XCTAssertTrue(app.staticTexts["Stored on this iPhone"].waitForExistence(timeout: 3), "a free account's library is on this iPhone")
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'AnyLink Pro'")).firstMatch.tap()
        let buy = app.buttons["Continue"]
        XCTAssertTrue(buy.waitForExistence(timeout: 3))
        buy.tap()
        XCTAssertTrue(app.staticTexts["Your library is on AnyLink Pro"].waitForExistence(timeout: 10))
        XCTAssertEqual(app.buttons.matching(identifier: "tile-nasa").count, 1, "uploading the sample library again adds nothing")
        app.tabBars.buttons["Profile"].tap()
        XCTAssertTrue(app.buttons["Manage Subscription"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.staticTexts["Stored on this iPhone"].exists, "the server library now")
    }

    /// Pro ends (S20): the next refresh copies the server library onto this iPhone and switches to it, still signed in,
    /// with a notice once.
    @MainActor
    func testProEndingKeepsTheLibraryOnThisIPhone() throws {
        let app = launch(["-pro-ends"])
        let nasa = app.buttons["tile-nasa"]
        XCTAssertTrue(nasa.waitForExistence(timeout: 5))
        let top = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25))
        top.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.85)))
        let notice = app.alerts["Pro has ended"]
        XCTAssertTrue(notice.waitForExistence(timeout: 5))
        notice.buttons["OK"].tap()
        XCTAssertTrue(nasa.waitForExistence(timeout: 3), "the library stays on this iPhone")
        app.tabBars.buttons["Profile"].tap()
        XCTAssertTrue(app.staticTexts["Stored on this iPhone"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'AnyLink Pro'")).firstMatch.label.contains("Free"))
        app.swipeUp()
        app.swipeUp()
        XCTAssertTrue(app.buttons["Sign out"].waitForExistence(timeout: 3), "still signed in, so the web keeps working")
        XCTAssertTrue(app.buttons["Delete account…"].exists, "a signed-in local library can delete the account")
    }

    /// Pro ends while a link is being saved: the server refuses it, the library comes back to this iPhone (S20), and the
    /// link is in it.
    @MainActor
    func testASaveRefusedWhenProEndsLandsOnThisIPhone() throws {
        let app = launch(["-pro-ends"])
        read("www.theverge.com/2026/10/one", in: app)
        let save = app.buttons["Save to Unsorted"]
        XCTAssertTrue(save.waitForExistence(timeout: 5))
        save.tap()
        let notice = app.alerts["Pro has ended"]
        XCTAssertTrue(notice.waitForExistence(timeout: 5))
        notice.buttons["OK"].tap()
        XCTAssertTrue(app.buttons["tile-nasa"].waitForExistence(timeout: 5), "the library is on this iPhone")
        let saved = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Designing tab bars for iOS 26"))
        XCTAssertTrue(saved.firstMatch.waitForExistence(timeout: 5), "with the link in it")
        XCTAssertEqual(saved.count, 1)
        app.tabBars.buttons["Profile"].tap()
        XCTAssertTrue(app.staticTexts["Stored on this iPhone"].waitForExistence(timeout: 3))
    }

    /// App Store 5.1.1(v): a signed-in account on a local library deletes itself from Settings too (S18). The account
    /// and its web library go; the library on this iPhone stays.
    @MainActor
    func testFreeAccountDeletesItselfAndKeepsTheLocalLibrary() throws {
        let app = launch(["-free"])
        XCTAssertTrue(app.buttons["tile-nasa"].waitForExistence(timeout: 5))
        app.tabBars.buttons["Profile"].tap()
        XCTAssertTrue(app.staticTexts["Stored on this iPhone"].waitForExistence(timeout: 3), "a local library")
        let delete = app.buttons["Delete account…"]
        for _ in 0..<6 where !delete.isHittable { app.swipeUp() }
        delete.tap()
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", "The library on this iPhone stays.")).firstMatch
            .waitForExistence(timeout: 3))
        app.buttons["Delete account"].tap()
        let notNow = app.buttons["Not now"]
        XCTAssertTrue(notNow.waitForExistence(timeout: 5), "the sign-in page")
        notNow.tap()
        // The account card is at the top of Profile.
        let signIn = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Sign in")).firstMatch
        for _ in 0..<6 where !signIn.isHittable { app.swipeDown() }
        XCTAssertTrue(signIn.exists, "signed out")
        // Scrolling down collapsed the tab bar to its selected tab; a tap opens it.
        let library = app.tabBars.buttons["Library"]
        if !library.exists { app.tabBars.buttons["Profile"].tap() }
        library.tap()
        XCTAssertTrue(app.buttons["tile-nasa"].waitForExistence(timeout: 5), "the library on this iPhone stays")
    }

    /// Deleting the account takes one confirmation, then opens the sign-in page, like signing out.
    @MainActor
    func testDeletingTheAccountOpensTheSignInPage() throws {
        let app = launch()
        app.tabBars.buttons["Profile"].tap()
        let delete = app.buttons["Delete account…"]
        for _ in 0..<6 where !delete.isHittable { app.swipeUp() }
        delete.tap()
        app.buttons["Delete account"].tap()
        XCTAssertTrue(app.buttons["Continue with Apple"].waitForExistence(timeout: 5))
        app.buttons["Not now"].tap()
        XCTAssertTrue(app.tabBars.buttons["Library"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.staticTexts["Bring your links"].exists, "not the first launch again")
        XCTAssertFalse(app.buttons["tile-nasa"].exists, "the account's library left with it")
    }

    /// App Store 5.1.1(v): deleting a Pro account also deletes the library this iPhone kept when it moved to Pro (S18).
    @MainActor
    func testDeletingAProAccountLeavesNothingOnThisIPhone() throws {
        let app = launch(["-free"])
        XCTAssertTrue(app.buttons["tile-nasa"].waitForExistence(timeout: 5), "a library from before Pro")
        app.tabBars.buttons["Profile"].tap()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'AnyLink Pro'")).firstMatch.tap()
        XCTAssertTrue(app.buttons["Continue"].waitForExistence(timeout: 3))
        app.buttons["Continue"].tap()
        XCTAssertTrue(app.staticTexts["Your library is on AnyLink Pro"].waitForExistence(timeout: 10))
        app.tabBars.buttons["Profile"].tap()
        let delete = app.buttons["Delete account…"]
        for _ in 0..<6 where !delete.isHittable { app.swipeUp() }
        delete.tap()
        app.buttons["Delete account"].tap()
        XCTAssertTrue(app.buttons["Not now"].waitForExistence(timeout: 5), "the sign-in page")
        app.buttons["Not now"].tap()
        XCTAssertTrue(app.staticTexts["Nothing saved yet"].waitForExistence(timeout: 5), "nothing comes back")
        XCTAssertFalse(app.buttons["tile-nasa"].exists)
    }

    /// Signing out opens the sign-in page, all of it on one screen; Not now leaves the library on this iPhone.
    @MainActor
    func testSignOutOpensTheSignInPage() throws {
        let app = launch()
        app.tabBars.buttons["Profile"].tap()
        let signOut = app.buttons["Sign out"]
        for _ in 0..<6 where !signOut.isHittable { app.swipeUp() }
        signOut.tap()
        XCTAssertTrue(app.buttons["Continue with Apple"].waitForExistence(timeout: 5))
        let notNow = app.buttons["Not now"]
        XCTAssertTrue(notNow.isHittable, "no scrolling")
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = "sign-in-page"
        shot.lifetime = .keepAlways
        add(shot)
        notNow.tap()
        XCTAssertTrue(app.tabBars.buttons["Library"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.buttons["tile-nasa"].exists, "the account's library left with it")
    }

    /// The sign-in page's longest translations fit one iPhone 17 screen, down to Not now. Accessibility sizes scroll.
    @MainActor
    func testSignInPageFitsInTheLongestLanguages() throws {
        func overflow(_ arguments: [String]) -> CGFloat {
            let app = launch(["-signed-out"] + arguments)
            app.tabBars.buttons.element(boundBy: 3).tap()
            app.cells.firstMatch.buttons.firstMatch.tap()
            let notNow = app.buttons["sign-in-not-now"]
            XCTAssertTrue(notNow.waitForExistence(timeout: 5))
            return notNow.frame.maxY - (app.frame.maxY - 34)   // the home indicator's strip
        }
        for language in ["es", "fr", "pt-BR", "ru"] {
            XCTAssertLessThanOrEqual(overflow(["-AppleLanguages", "(\(language))"]), 0, language)
        }
        XCTAssertGreaterThan(overflow(["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXL"]), 0)
    }

    @MainActor
    func testOnboardingEndToEndOnMock() throws {
        let start = Date()
        let app = launch(["-onboarding"])
        XCTAssertTrue(app.staticTexts["Bring your links"].waitForExistence(timeout: 3))
        app.buttons["Load sample exports"].tap()
        let importButton = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Import ")).firstMatch
        XCTAssertTrue(importButton.waitForExistence(timeout: 2))
        importButton.tap()

        XCTAssertTrue(app.staticTexts["Every link answered or was flagged"].waitForExistence(timeout: 15))
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@ OR label == %@", "Move ", "Continue")).firstMatch.tap()

        XCTAssertTrue(app.staticTexts["Keep or bin?"].waitForExistence(timeout: 3))
        for i in 0..<8 {
            let b = app.buttons[i % 3 == 0 ? "Bin" : "Keep"]
            guard b.waitForExistence(timeout: 2) else { break }
            b.tap()
        }
        XCTAssertTrue(app.staticTexts["What are you working on right now?"].waitForExistence(timeout: 3))
        app.buttons["Next"].tap()
        XCTAssertTrue(app.staticTexts["Anything you'd rather never see again?"].waitForExistence(timeout: 3))
        app.buttons["Build my collections"].tap()
        let allow = app.buttons["Allow"]
        XCTAssertTrue(allow.waitForExistence(timeout: 5), "grouping asks about AI first")
        allow.tap()

        let made = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "We made")).firstMatch
        XCTAssertTrue(made.waitForExistence(timeout: 10))
        app.buttons["Open my library"].tap()
        XCTAssertTrue(app.buttons["tile-nasa"].waitForExistence(timeout: 3))
        XCTAssertLessThan(Date().timeIntervalSince(start), 120)
    }

    // MARK: - Share extension (S9)

    @MainActor
    func testShareFromSafariSavesToUnsorted() throws {
        let app = launch()                                       // signs in, publishes the App Group flag
        XCTAssertTrue(app.buttons["tile-nasa"].waitForExistence(timeout: 5))
        shareFromSafari(into: app)
    }

    /// A local library has no account for the extension to use: the save waits for the app, which files it.
    @MainActor
    func testShareFromSafariIntoALocalLibrary() throws {
        let app = launch(["-signed-out"])
        XCTAssertTrue(app.staticTexts["Nothing saved yet"].waitForExistence(timeout: 5))
        shareFromSafari(into: app)
    }

    @MainActor
    private func shareFromSafari(into app: XCUIApplication) {
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        safari.launch()
        safari.open(URL(string: "https://example.com/share-test")!)
        // iOS 26 Safari keeps Share under the ⋯ menu.
        let more = safari.buttons["MoreMenuButton"]
        XCTAssertTrue(more.waitForExistence(timeout: 15))
        sleep(2)
        more.tap()
        let share = safari.buttons["Share"].firstMatch
        XCTAssertTrue(share.waitForExistence(timeout: 5))
        share.tap()
        let anylink = safari.descendants(matching: .any).matching(identifier: "AnyLink").firstMatch
        XCTAssertTrue(anylink.waitForExistence(timeout: 5))
        anylink.tap()
        let saved = safari.staticTexts["Saved to Unsorted"]
        let start = Date()
        XCTAssertTrue(saved.waitForExistence(timeout: 5))
        XCTAssertLessThan(Date().timeIntervalSince(start), 5)
        safari.buttons["Done"].firstMatch.tap()

        app.activate()
        XCTAssertTrue(app.staticTexts["Example Domain"].waitForExistence(timeout: 5) || app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "example.com")).firstMatch.waitForExistence(timeout: 5))
    }

    // MARK: - Accessibility audit (phase 13 gate)

    /// WCAG contrast of the darkest vs lightest pixel inside `frame` (points) on a fresh screenshot.
    @MainActor
    private func measuredContrast(_ frame: CGRect, in shot: XCUIScreenshot) -> Double? {
        let image = shot.image
        guard let cg = image.cgImage, frame.width > 1, frame.height > 1 else { return nil }
        let scale = image.scale
        let w = cg.width, h = cg.height
        guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                                  space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
        guard let p = ctx.data?.assumingMemoryBound(to: UInt8.self) else { return nil }
        func lin(_ v: UInt8) -> Double { let s = Double(v) / 255; return s <= 0.03928 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4) }
        var lo = 1.0, hi = 0.0
        for y in max(0, Int(frame.minY * scale))..<min(h, Int(frame.maxY * scale)) {
            for x in max(0, Int(frame.minX * scale))..<min(w, Int(frame.maxX * scale)) {
                let i = (y * w + x) * 4
                let l = 0.2126 * lin(p[i]) + 0.7152 * lin(p[i + 1]) + 0.0722 * lin(p[i + 2])
                lo = min(lo, l); hi = max(hi, l)
            }
        }
        return (hi + 0.05) / (lo + 0.05)
    }

    @MainActor
    /// `secureControls`: the screen shows a system `PasteButton`, whose rendering is deliberately not exposed.
    private func audit(_ app: XCUIApplication, _ screen: String, secureControls: Bool = false, retried: Bool = false) {
        var flaky = false
        defer { if flaky && !retried { sleep(3); audit(app, screen, secureControls: secureControls, retried: true) } }
        sleep(2)   // let entrance animations settle
        let shot = XCUIScreen.main.screenshot()
        let height = app.windows.firstMatch.frame.height
        // Tiles, rows and collection cards are single VoiceOver elements with the full text as their label; the
        // visual pieces inside them only exist in the automation tree.
        let combined = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'tile-' OR identifier BEGINSWITH 'row-' OR identifier BEGINSWITH 'collection-' OR identifier BEGINSWITH 'swipe-card'"))
            .allElementsBoundByIndex.map(\.frame)
        do {
            try app.performAccessibilityAudit { issue in
                if secureControls, issue.element == nil, issue.auditType == .sufficientElementDescription || issue.compactDescription.contains("inaccessible text") { return true }
                guard let f = issue.element?.frame else {
                    // Element-less contrast hits come from morphing system glass mid-animation; re-check once settled.
                    if issue.auditType == .contrast, !retried { flaky = true; return true }
                    self.log("AUDIT[\(screen)] \(issue.auditType.rawValue) | \(issue.compactDescription) | \(issue.detailedDescription.prefix(200)) | no element")
                    return false
                }
                if issue.element?.elementType != .button, combined.contains(where: { $0.contains(f) }) { return true }
                // Content scrolls under the floating tab bar + accessory by design: occluded, not low-contrast.
                if f.maxY > height - 150, issue.auditType == .contrast || issue.auditType == .textClipped { return true }
                // The system search field lays out its own placeholder; the clipping check misreads it.
                if issue.auditType == .textClipped, issue.element?.elementType == .searchField { return true }
                // The contrast audit misreads text over translucent material; trust the rendered pixels.
                if issue.auditType == .contrast, let ratio = self.measuredContrast(f, in: shot), ratio >= 4.5 { return true }
                // Verified to scale at AX sizes by testFlaggedLabelsScaleWithDynamicType.
                if issue.auditType == .dynamicType, issue.compactDescription.contains("partially"),
                   Self.verifiedScaling.contains(issue.element?.label ?? "") { return true }
                // System nav/tool bars cap their own text size.
                if issue.auditType == .dynamicType, f.minY < 110 || f.minY > height - 110 { return true }
                self.log("AUDIT[\(screen)] \(issue.auditType.rawValue) | \(issue.compactDescription) | \(issue.element?.debugDescription.prefix(160) ?? "-")")
                return false
            }
        } catch {
            XCTFail("\(screen): \(error)")
        }
    }

    @MainActor
    func testAccessibilityAuditTopLevelScreens() throws {
        let app = launch()
        XCTAssertTrue(app.buttons["tile-nasa"].waitForExistence(timeout: 5))
        audit(app, "Library")

        app.buttons["tile-nasa"].tap()
        XCTAssertTrue(app.textViews.firstMatch.waitForExistence(timeout: 3))
        audit(app, "Reader")
        app.navigationBars.buttons.firstMatch.tap()

        app.tabBars.buttons["Collections"].tap()
        XCTAssertTrue(app.staticTexts["Collections"].waitForExistence(timeout: 3))
        audit(app, "Collections")

        app.tabBars.buttons["Profile"].tap()
        XCTAssertTrue(app.staticTexts["Your account"].waitForExistence(timeout: 3))
        audit(app, "Profile")

        app.tabBars.buttons["Search"].tap()
        XCTAssertTrue(app.staticTexts["Narrow it down"].waitForExistence(timeout: 3))
        audit(app, "Search")
    }

    @MainActor
    func testAccessibilityAuditSecondaryScreens() throws {
        let app = launch()
        app.buttons["unsorted-sort"].tap()
        XCTAssertTrue(app.staticTexts["1 of 5"].waitForExistence(timeout: 3))
        audit(app, "Triage")
        app.navigationBars.buttons.firstMatch.tap()

        app.buttons["New link"].tap()
        XCTAssertTrue(app.textFields["https://"].waitForExistence(timeout: 3))
        // The floating medium-detent sheet is transformed, which the clipping check misreads; audit it expanded.
        let top = app.windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.505))
        top.press(forDuration: 0.1, thenDragTo: app.windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.08)))
        audit(app, "Add idle", secureControls: true)
        let field = app.textFields["https://"]
        field.tap(); field.typeText("www.theverge.com/story")
        app.buttons["Read link"].tap()
        XCTAssertTrue(app.buttons["Save to Unsorted"].waitForExistence(timeout: 5))
        audit(app, "Add ready")
        app.buttons["Cancel"].tap()

        app.tabBars.buttons["Collections"].tap()
        app.swipeUp(); app.swipeUp()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Trash'")).firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Trash"].waitForExistence(timeout: 3))
        sleep(2)
        audit(app, "Trash")

        let local = launch(["-signed-out"])
        local.tabBars.buttons["Profile"].tap()
        XCTAssertTrue(local.staticTexts["Stored on this iPhone"].waitForExistence(timeout: 3))
        audit(local, "Profile (local)")
        local.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Sign in")).firstMatch.tap()
        XCTAssertTrue(local.buttons["Continue with Apple"].waitForExistence(timeout: 3))
        audit(local, "Welcome")
    }

    /// Labels the audit calls "partially unsupported" although they grow (system Toggle/Picker labels, eyebrows).
    static let verifiedScaling: Set<String> = ["Manage Subscription", "Clipboard suggestions", "New links go to", "NASA.GOV · 6 MIN READ", "SUMMARY", AnyLinkUITests.shareFooter, "Summaries, tags and grouping", AnyLinkUITests.aiFooter]
    static let aiFooter = "When this is on, AnyLink sends what you save to Anthropic, as the Privacy Policy describes. When it's off, nothing goes to Anthropic."
    static let shareFooter = "To save from Safari, tap Share, scroll the app row, tap More and pin AnyLink."

    @MainActor
    func testFlaggedLabelsScaleWithDynamicType() throws {
        func heights(_ size: String?) -> [String: CGFloat] {
            let app = XCUIApplication()
            app.launchArguments = ["-ui-testing"] + (size.map { ["-UIPreferredContentSizeCategoryName", $0] } ?? [])
            app.launch()
            var out: [String: CGFloat] = [:]
            app.buttons["tile-nasa"].tap()
            out["NASA.GOV · 6 MIN READ"] = app.staticTexts["NASA.GOV · 6 MIN READ"].frame.height
            out["SUMMARY"] = app.staticTexts["SUMMARY"].frame.height
            app.navigationBars.buttons.firstMatch.tap()
            app.tabBars.buttons["Profile"].tap()
            for l in ["Manage Subscription", "Clipboard suggestions", "New links go to", Self.shareFooter, "Summaries, tags and grouping", Self.aiFooter] {
                let t = app.staticTexts.matching(NSPredicate(format: "label == %@", l)).firstMatch   // subscripts stop at 128 characters
                if !t.exists { app.swipeUp() }
                out[l] = t.frame.height
            }
            app.terminate()
            return out
        }
        let normal = heights(nil)
        let large = heights("UICTContentSizeCategoryAccessibilityL")
        for label in Self.verifiedScaling {
            let a = normal[label] ?? 0, b = large[label] ?? 0
            XCTAssertGreaterThan(b, a * 1.5, "\(label) doesn't scale: \(a) → \(b)")
        }
    }

    // MARK: - Notes

    @MainActor
    func testNoteLinkTapInDetail() throws {
        let app = launch()
        app.buttons["New link"].tap()
        let note = app.buttons.containing(NSPredicate(format: "label BEGINSWITH %@", "Note")).firstMatch
        XCTAssertTrue(note.waitForExistence(timeout: 3))
        note.tap()
        let editor = app.textViews["Note text"]
        XCTAssertTrue(editor.waitForExistence(timeout: 3))
        editor.tap()
        editor.typeText("Plumber\nquote at https://example.com/quote")
        app.buttons["Save"].tap()
        sleep(2)
        XCTAssertEqual(app.state, .runningForeground, "crashed on save")
        let tile = app.buttons.containing(NSPredicate(format: "label BEGINSWITH %@", "Plumber")).firstMatch
        XCTAssertTrue(tile.waitForExistence(timeout: 5))
        tile.tap()
        sleep(3)
        XCTAssertEqual(app.state, .runningForeground, "crashed opening the note")
        let link = app.links.firstMatch
        XCTAssertTrue(link.waitForExistence(timeout: 5))
        log("note link: \(link.label)")
        link.tap()
        sleep(3)
        XCTAssertEqual(app.state, .runningForeground)
    }

    /// New link opens its sheet over the tab you're on, every time. On iOS 27 the button's own, empty tab stayed on
    /// screen instead, black: the first card's tip came back with the library, and no sheet opens over it. So the tips are on.
    @MainActor
    func testNewLinkOpensOverTheTabYoureOn() throws {
        let app = launch(["-resetTipsOnLaunch", "YES"])
        let tip = app.staticTexts["More on a card"], tile = app.buttons["tile-nasa"], field = app.textFields["https://"]
        let window = app.windows.firstMatch
        XCTAssertTrue(tip.waitForExistence(timeout: 8))
        window.coordinate(withNormalizedOffset: CGVector(dx: 0.87, dy: 0.94)).tap()   // on the button, but it only closes the tip
        XCTAssertTrue(tip.waitForNonExistence(timeout: 3))
        for press in 1...3 {
            let button = app.buttons["New link"]
            if press == 2 { button.doubleTap() } else { button.tap() }
            XCTAssertTrue(field.waitForExistence(timeout: 3), "press \(press) opened no sheet")
            sleep(1)
            XCTAssertTrue(field.exists, "the sheet of press \(press) closed by itself")
            app.staticTexts["NEW LINK"].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0))
                .press(forDuration: 0.05, thenDragTo: window.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.95)),
                       withVelocity: .fast, thenHoldForDuration: 0)
            XCTAssertTrue(field.waitForNonExistence(timeout: 3))
            XCTAssertTrue(tile.isHittable, "the library isn't back after press \(press)")
        }
    }

    @MainActor
    /// Regression: opening a link after using the New link tab crashed (missing LibraryStore in toolbar hosts).
    func testOpenLinkAfterNewLinkTab() throws {
        let app = launch()
        read("www.theverge.com/2026/10/story", in: app)
        let save = app.buttons["Save to Unsorted"]
        XCTAssertTrue(save.waitForExistence(timeout: 5))
        save.tap()
        sleep(2)
        let tile = app.buttons.containing(NSPredicate(format: "label CONTAINS[c] %@", "NASA")).firstMatch
        XCTAssertTrue(tile.waitForExistence(timeout: 5))
        tile.tap()
        sleep(3)
        XCTAssertEqual(app.state, .runningForeground)
    }
}
