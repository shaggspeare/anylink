# 04 · Screens (version B)

Reference device: iPhone 402 × 874 pt. Safe area: top 62, bottom 34. Every screen lists:

- **Layout**, top to bottom;
- **States**, all of which must have previews;
- **Interactions**;
- **Copy**, verbatim;
- **Done when**, the acceptance criteria.

Nav bar convention: tab roots use a large title in `AL.Font.largeTitle` (Instrument Sans), drawn as the first row of
the scroll content. Floating glass controls sit at y=62 (44 pt high, 16 pt side inset). Use `.toolbar` items with
glass where possible. Hide the system navigation title on tab roots so the brand title shows.

---

## S0 · First launch (no sign-in)

There's no sign-in wall (ADR 0002). A new install opens the Library tab on its **local library**: empty, and on this
iPhone only while iCloud sync is parked (`AppConfig.iCloudSync`).

- With an empty library and onboarding never finished, the import flow (S2) opens over it first. Its "Start with an
  empty library" closes it onto S6's empty state.
- With iCloud sync on, a second device's library can still be arriving from iCloud. The import flow offers itself all the same; the
  library fills in when CloudKit delivers, with no prompt.
- Sign-in lives in Settings (S18 → **Sign in**, which opens S1).

**Done when:** a fresh install shows the library or the import flow, never Welcome. Saving works with no account.

---

## S1 · Welcome / Sign in

Opened from Settings → **Sign in** as a sheet (`SheetRoute.signIn`), only when nobody is signed in, and by itself after
**Sign out** and **Delete account…** (S18). It's no longer the first screen (S0).

**Layout:** one iPhone 17 screen in every language, **Not now** included. The headline and the demo's title shrink to two
lines, and the demo's photo takes whatever height is left (56–120). Smaller screens and larger text scroll.
- `Orbs(.addLink)`.
- Logo (chain mark 30) + "AnyLink" (17/600, −0.6).
- Demo: a URL capsule "nasa.gov/missions/artemis/suit-cost" (mono 12), the eyebrow "↓ AnyLink reads it", and a
  290-wide sample card (hero, nasa.gov · 6 min read, title). The card floats gently; it is static under Reduce Motion.
- Headline `hero`: "Paste anything." / "We read the rest."
- A three-column strip:
  - **Save**: "from any app's share sheet"
  - **Organise**: "collections build themselves"
  - **Find**: "even inside the article text"
- Lead (ink .75): "Have Pro? Sign in to see the same library here and on the web."
- `SignInWithAppleButton` (h52, `.signInWithAppleButtonStyle(colorScheme == .dark ? .white : .black)`), then
  **Continue with email** (glass, h52).
- **Not now** (SF 15 semibold, ink .60, full width, 44 high): closes the sheet.

**States:** idle · signing in (button disabled, progress) · error toast "Couldn't sign in. Try again."

**Interactions:**
- Apple sign-in → `AuthService` → the sheet closes, then the app asks the server for the account's plan:
  - **Pro**: the local library moves into the account's server library (S20), then the app switches to it.
  - **Free**: the local library stays, with the toast `toast.signedInFree` "Signed in. Without Pro, your library stays
    on this iPhone."
  - No answer (offline): the local library stays, and the app asks again the next time it becomes active.
- Signing in with Apple also sends the server Apple's one-time code, so deleting the account can end that grant (S18).
  Nobody waits for it, and a failure shows nothing.
- Email → a sheet with an email field and "Send link", then "Check your inbox — the link signs you in on this iPhone."

**Done when:** works with the Supabase Apple provider. MockAPI auth succeeds instantly under `-ui-testing`.

---

## S2 · Onboarding 1: Import

**Header** (all onboarding steps): a 4-step indicator. The current step is a 22×4 signal bar; others are 8×4 (done:
ink .40, todo: ink .15). Then "1 of 4" (SF 13, ink .50). On the right, **Skip** (SF 15, ink .60), shown only on this
step.

**Layout:**
- Large title "Bring your links". Lead: "Your exports go only into your own library. Dead links get stripped out next."
- Six source **tiles** in a 2-column grid under eyebrow headers "On this iPhone" and "From a computer": frosted r20,
  padding 14, min height 124; a 36×36 r11 icon tile, the name (15/600) and a few words (meta). A chosen tile gets a
  2 pt ink border, a checkmark and "{n} links"; a failed one an orange alert icon. Tapping a tile opens its **sheet**
  (medium/large, canvas background): icon + name + subtitle, numbered steps (ink circles), a footnote with the
  source's limits, the chosen strip or the error, and the CTA pinned at the bottom — **Choose file** (alPrimary;
  "Choose another file" once chosen) or the system `PasteButton` for text. A file that reads fine closes the sheet.
  Sources:
  - **Safari bookmarks** (`safari`): "Folders come along and help build your collections". Steps: Settings → Apps →
    Safari → Export · Tick Bookmarks only → Save to Downloads · Choose file → Downloads → the "Safari Export" zip.
    Note: needs iOS 18.2+, pick the zip as it is.
  - **WhatsApp chat** (`bubble.left.and.bubble.right`): "“Message yourself”, or any chat full of links". Steps: Open
    the chat → tap its name · Export Chat → Without Media · Save to Files, then pick the zip. Note: the message is kept
    as context; in a group, other people's links come in too.
  - **Text with links** (`text.alignleft`): "Notes, an email, a list — every link gets picked out". A system
    `PasteButton` instead of Choose file (no paste prompt). Note: only http/www links; each line is the context.
  - **Chrome, Firefox, Edge** (`book`): "Any browser's HTML bookmarks export". Steps: bookmark manager → Export →
    HTML → AirDrop or iCloud Drive. Note: their iPhone apps can't export.
  - **Raindrop, Pocket** (id `readlater`): "Folders, tags and notes". Raindrop's CSV or HTML (app.raindrop.io → Settings →
    Backups), or the zip, CSV or HTML exported from Pocket before it closed. Folders help build the collections; tags and
    notes stay on their links. Not brought in: favourites, highlights, and which Pocket saves were archived. A CSV with a
    password column is refused.
  - **Telegram Saved Messages** (`paperplane`): "Message text is kept as context". Steps: install Telegram Desktop ·
    Saved Messages → ⋮ → Export chat history · untick media, Machine-readable JSON · AirDrop result.json. Note: not
    the iPhone app or the Mac App Store "Telegram"; a new desktop login waits 24 h unless approved on the phone; only
    Saved Messages is read.
- Bottom (solid canvas background, so tiles scroll under it): **Import {n} links** (ink h52; disabled with the label "Choose a file to import" when n = 0), then a text
  button **Start with an empty library**.

**Interactions:**
- `.fileImporter(allowedContentTypes: [.html, .json, .zip, .plainText, .commaSeparatedText], allowsMultipleSelection: true)`.
- Parse on device with `ImportParsers` (mirrors the web's `src/lib/import/parse.ts`): zips (Safari, WhatsApp) are
  opened in place; Netscape HTML keeps the folder path and `ADD_DATE`; Telegram JSON and WhatsApp `_chat.txt` keep the
  message text as context; plain text keeps the line. Sources: `safari`, `chrome`, `whatsapp`, `telegram`, `text`.
- Merge the results; the first occurrence of a URL wins. Max 5,000 links. Then `POST /api/import`.

**Errors** (notice under the card, verbatim from spec §4.15):
- "No links in that file. A Chrome bookmarks export or a Telegram result.json both work."
- "Couldn't read that file — is it the export itself, rather than a zip of it?"
- "The import didn't go through. Nothing was saved — try again."

**Done when:** both parsers have unit tests on real export samples in `Fixtures`, and the counts are correct.

## S3 · Onboarding 2: Clean

**Layout:**
- Title "Checking what still exists".
- A 176 pt ring (track ink .07, lime progress, width 12) with the checked count in the centre (40/600, monospaced
  digits) and "of {total} checked".
- A glass status pill:
  - while running: pulsing signal dot + "You can leave — we'll keep checking";
  - when done: green check + "Every link answered or was flagged".
- "Found so far" + a frosted list of three selectable rows (check circle, name, description, count):
  - **Gone**: "404 or 410 — the page no longer exists" (selected by default)
  - **Parked domains**: "The domain is for sale now" (selected)
  - **No answer**: "Often a temporary outage — kept by default" (not selected)
- Bottom: **Move {n} to Trash** (n = sum of selected groups; "Continue" when 0), then text **Keep them all for now**.

**Behaviour:**
- Call `POST /api/import/check` (NDJSON) and repeat while `remaining > 0`.
- Map `status` 404/410 → Gone, 1 → Parked, 0 → No answer.
- The step is resumable. If the user leaves, resume on next launch from the onboarding banner.
- *Review all* (optional) pushes a list of dead links with status codes.

**Done when:** the progress animates with streamed events, and the Mock replays a 1,284-link run in ~3 s.

## S4 · Onboarding 3: Keep or bin

**Layout:**
- Title "Keep or bin?" with a lead "{i} of 8 · sampled across your sites".
- A `SwipeCardStack` card showing: hero, badge + domain, title (19/600), the import context (folder path or "Telegram · “for the redesign”") and the saved date.
- Bottom: a 64 pt ink ✕ **Bin** button and a 64 pt lime ✓ **Keep** button, each labelled below.
- Footnote: "Swipe right to keep, left to bin." / "Binned links go to Trash, not away forever."

**Behaviour:**
- Eight cards, sampled across domains.
- Binning moves the link to Trash.
- Each decision logs a `keep`/`kill` signal.
- The free-text questions from spec §4.15 come on the next screen, one per screen: "What are you working on right
  now?" and "Anything you'd rather never see again?". Each has suggestion chips built from the folder names and
  top domains, plus a text field.
- **Build my collections** calls `POST /api/import/group`.

## S5 · Onboarding 4: Collections result

**Layout:**
- Title "We made {n} collections". Lead: "Based on what you told us. Bin any that miss."
- One frosted card per collection:
  - dot, name (16/600), count;
  - reasoning (12.5, ink .55). When binned, the reasoning is replaced by "Binned — its {n} links go back to Unsorted.", and the card dims to .6;
  - 3 sample titles with 18 pt badges;
  - a `KeepBinSegment`.
- A glass footer pinned at the bottom: "{k} kept · {b} binned — {n} links go back to Unsorted", then **Open my library**.
- While grouping: "Building your collections" / "Reading every title against what you just told us. About twenty seconds." with an indeterminate ring.

**Done when:** binning sends the links back to Unsorted, deletes the collection and logs a signal. The summary updates live.

---

## S6 · Library (tab 1)

**Layout:**
- `Orbs(.library)`.
- Top-right glass capsule: **layout switch** (`list.bullet` ⇄ `square.grid.2x2`) and a **Sort** `Menu`:
  Newest first · Oldest first · Title A–Z · Site A–Z · My order.
- Large title "Library".
- Scope chips, built-in filters with counts (hide a chip when its count is 0, except All):
  All · Unsorted · Favorites · Videos · Products · Recipes · Articles · Notes · Images.
- `UnsortedBanner`, shown when Unsorted > 0 and scope = All.
- `FiveBanner`, "Five saves to come back to" → S21, shown under it when scope = All and there are five to pick. Finishing
  S21 or tapping ✕ ("Hide for a week") hides it for seven days, on this device.
- Content: the `LinkTile` grid, or `LinkRow` list grouped by save date (Today · Yesterday · Earlier this week ·
  month names) when sort = Newest.
- Bottom: the `PasteAccessory` and the tab bar.

**States:**
- tiles · rows · loading skeleton (6 grey tiles) · pull to refresh (`.refreshable`) · entrance animation
- plain imported cards (no image, no excerpt) · scope with no results ("Nothing here yet.") · offline banner
- **empty library** (below) · **select mode** (below)

**Empty library:**
- Three dashed placeholder tiles, then the title "Nothing saved yet" and the lead "Three ways in. The share sheet is the one you'll use most."
- A frosted list of three rows, each with a numbered tile:
  1. **Share from any app**: "In Safari, tap Share → AnyLink. Pin it to the top row."
  2. **Paste a link**: "Copy a URL, then tap Paste at the bottom of any tab."
  3. **Import what you have**: "Browser bookmarks or Telegram Saved Messages." Opens onboarding at Import.
- Below the list, the Share sheet tip (`07` § TipKit) as a card, until it's closed.

**Interactions:**
- Tap a tile or row → `Route.link`.
- Long press → context menu (S7).
- Rows: swipe actions (leading Favorite; trailing Move, Trash).
- **Select mode** (entered from the capsule's select button or the context menu's *Select*):
  - The nav becomes **Select All / Deselect All** · "{n} Selected" · **Done** (ink).
  - Tiles show check discs. Rows use `List(selection:)`, so two-finger pan selection comes free.
  - The tab bar and accessory are replaced by a glass bottom toolbar: **Move** (sheet with the collection list) ·
    **Tag** (sheet: field + suggestions) · **Archive** · **Trash** (red; confirmation dialog
    "Delete {n} links?" / "They move to Trash. You can restore them from there." / **Move to Trash**).
  - Toolbar buttons are disabled when nothing is selected.
- Sort = My order: tiles get `.draggable` and `.dropDestination` (P1). Dropping saves the order with `POST /api/links/order`.

**Toasts:**
- "Moved to Trash" · "{n} links moved to Trash" · "Moved to {collection}" (each with Undo)
- "Archived {n} links" (Undo)
- "Tagged {n} links #{tag}"
- "Added to favorites" / "Removed from favorites"

**Done when:** all states have previews. Undo restores exactly the previous state. VoiceOver reads each tile as one
element with rotor actions.

## S7 · Link context menu

`.contextMenu(menuItems:preview:)` on tiles and rows.

**Preview:** 310 wide, paper background, hero h140, "domain · meta · collection", title 17/600, 2-line excerpt.
Tapping the preview opens the link.

**Items:**
1. Open Original
2. Share… (`ShareLink`)
3. Copy Link → "Link copied"
4. *(divider)*
5. **Move to…** (sub-`Menu` listing collections other than the current one, each with its colour dot)
6. Favorite / Unfavorite
7. Select
8. *(divider)*
9. **Move to Trash** (destructive)

There's no card-size item on iPhone.

## S8 · Add a link sheet

Opened from the accessory, ⌘N, the Library empty state, or `anylink://add?url=`.

**Idle:** `.presentationDetents([.medium])`, system glass background.
- Grabber, then the eyebrow "NEW LINK" with a signal dot.
- `sheetHero`: "Paste anything." / "We read the rest."
- Clipboard line:
  - with a URL: lime dot + "There's a link on your clipboard";
  - without: grey dot + "Nothing to paste yet — type a URL below".
- **Paste & read**: a `PasteButton(payloadType: URL.self)` styled as the signal capsule, h56.
- "or type a URL" + a capsule URL field with a round ink → button. The field accepts input without a scheme and adds
  `https://`.
- A dashed card: "Faster from Safari" / "Share → AnyLink saves the page you're on in one tap." It opens the
  share-sheet tip.

**Crawling:** the detent animates to `.large`.
- Sheet header (SF): **Cancel** · "New link" · **Save now** (signal capsule; enabled; saves what is known so far).
- A preview card that "develops":
  - Step 0: skeleton hero (shimmer) and skeleton lines.
  - Step 1 (as soon as the domain is known): HeroFallback from `AL.identity(domain)`, the badge and the domain.
  - Step 2 (`preview` event): title, excerpt, "Article · 6 min".
  - Step 3 (`done`): tags.
- Status line (SF 13): "✓ Found the page · ● Reading it… · Tags", driven by `step` events. The dot pulses.
- "Collection — you can pick while it reads", followed by collection chips. Unsorted is preselected; the first 5 collections are shown.
- Tag skeleton capsules.

**Ready:**
- The header button becomes **Save**.
- The card title becomes an editable 2-line `TextField(axis: .vertical)` with a dashed underline.
- While the AI pass runs, an inline "✦ refining" chip (periwinkle) sits after the excerpt.
- "Save to": the same chips. The suggested collection gets a small ✦; it is never auto-selected.
- Tags: lime pills with ✕, plus "+ suggestion" outline chips. Suggestions are the crawler tags plus library tags
  mentioned in the title, excerpt or domain, max 8.
- Note field: "Why you saved this, what to do with it…".
- A pinned signal button: **Save to {collection}**.

**Excerpt only:** a notice above the card: "The site wouldn't give up the full page — this card is built from its metadata and written up by AI. Worth a glance before you save."

**Failed:**
- Notice: "The page wouldn't open ({reason}) — the title is guessed from the link. Edit it and save; nothing else is needed."
- The title comes from the `suggestedTitle` in the failure event, or from guessing the URL slug.
- No tags.

**Rules:**
- Principle 3: per-field `edited` flags; a `done` event never overwrites an edited field.
- Saving dismisses the sheet with `.success` haptics, and the new link appears first in Library.
- Toast "Saved to {collection}", or "Saved to {collection} — still reading the page" when saved mid-crawl. Both have Undo,
  which moves the link to Trash and says so: "Moved to Trash", with its own Undo.
- A link can be opened while it's still saving. Its page stays as it is when the save ends.
- **BACKEND:** saving mid-crawl requires the server to finish enrichment for a saved link (`05` § Gaps). Until then,
  keep the crawl stream alive in the app after save and `PATCH` the link when `done` arrives. If the app is
  backgrounded first, the link stays as saved.

**Done when:** the Mock streams success, excerpt-only and failed. Cancelling mid-crawl cancels the task.
Editing the title during "refining" survives the `done` event (unit-tested in `AddLinkModel`).

## S9 · Share Extension

Activation: a web URL (max 1), or text that contains a URL.

**Layout** (medium-sheet look, glass):
- Grabber, then a 48 pt lime check disc with "Saved to Unsorted" (22/600) and "You can close this — it's already in your library."
- A link row card: thumb 52 r13, domain, title. Below it, the status line:
  - while crawling: pulsing dot + "Summary and tags are on the way";
  - when done: ✓ + "Summary and tags added".
- "Move to": chips for the 4 most recent collections. Tapping one moves the link and changes the title to "Saved to {name}".
- "Add a note (optional)" field.
- **Done** (ink h52).

**Behaviour:**
- On appear, call `POST /api/links` immediately with the URL plus title and favicon from the extension context.
- Start the crawl in the background. Keep total memory under the extension limit (no image decoding beyond the thumb).
- Offline, or refused because Pro has just ended → write a `PendingSave` to the App Group store and show "Saved — it will
  sync when you're online."
- Auth comes from the shared keychain. The extension saves through the API only when the app uses a server library
  (App Group key `serverLibrary`).
- **Local library** (the app is signed out, or signed in on Free): no API call and no CloudKit. The save waits as a
  `PendingSave` in the App Group, and the sheet shows the usual "Saved to {collection}", Move to and note. The status
  line is a tray icon + `share.local` "Title and picture fill in when you open AnyLink." The app files the save and
  reads the page when it next becomes active. There's no signed-out state any more.

---

## S10 · Collections (tab 2)

**Layout:**
- Top-right: a glass **+** (New collection) and an avatar circle (initial on periwinkle) → Settings.
- Large title "Collections".
- Filter chips: Favorites (★) · Videos · Products · Recipes · Notes · Images · With a note · Untagged · Broken · Duplicates, each with its count
  and hidden when 0. Each opens `Route.filter`.
- Suggested filter banner (periwinkle .16 fill, .35 border):
  - "Make “{Tag}” a filter?" / "{n} links tagged #{tag}"
  - **Create** (ink) and ✕ (dismiss; remembered per device in `@AppStorage`).
  - Shown when a tag is on ≥ 3 live links and isn't already a collection or filter name.
- An Unsorted card (frosted): slate dot, "Unsorted", "{n} links waiting · new links land here", and **Sort** (lime) when n > 0.
- `CollectionCard` grid with a "New collection" cell at the end.
- "Custom filters": a frosted list with a periwinkle dot, the name, the query (monospaced 11, ink .45) and a count.
- "Tags": a wrapping chip cloud, top 10 by count.
- Quiet list (surface .45): Import links › · Trash {n} › · Delete empty collections ("Removed {n} empty collections").

**Sheets:**
- New collection: name field, 5 swatches (`AL.collectionSwatches`) as radio buttons, **Add collection**.
- Rename: the same sheet with the name prefilled.

## S11 · Collection

**Layout:**
- Back (glass circle).
- Top-right capsule: **Select** and ⋯. The ⋯ menu has Rename, Dissolve, Sort and Share list (P2).
- Dot 12 + large title, then "{n} links · made during import" (or "· new links land here" for Unsorted).
- `WhyCard`, shown for auto-made collections until the user taps Keep.
- For Unsorted: a signal button **Sort {n} links one by one** → Triage.
- Tag chips: All + the tags in this collection, single-select, horizontal scroll.
- A frosted `List` of `LinkRow`s.

**Empty:** "Nothing here yet — paste a link to save your first one into this collection."

**Dissolve:** confirmation dialog "Dissolving moves its links back to Unsorted and deletes the collection." /
**Dissolve collection** (destructive). Then pop back, with toast "{name} dissolved — {n} links back in Unsorted" and Undo.

**Accessory:** inside a collection it reads "Paste into {name}", and the Add sheet preselects this collection.

## S12 · Filter results

Back button; large title (the filter's name); an ink query chip (monospaced 11) with "{n} links"; rows with
"domain · collection" meta; empty state "No links match this filter."

---

## S13 · Search (tab 3, `Tab(role: .search)`)

**Layout:**
- Large title "Search".
- "Narrow it down": suggested token chips (outline; ✓ when active): Videos · Articles · Products · Favorites ·
  #{top tag} · #{second tag} · Not #work.
- Results:
  - **Empty query:**
    - "Recently saved": 5 rows.
    - "Saved filters": chips.
    - Hint: "Try async, #space or ramen. Search looks inside summaries and notes too."
  - **With a query:**
    - "Links · {n}" and a **Save as filter** button. Saving shows an alert with a name field prefilled from the
      query, then the toast "Saved as a filter in Collections".
    - Rows highlight the match with a lime `AttributedString` background and `onAccent` text. When the match is in
      the summary, note or article text rather than the title, a snippet box appears under the row:
      "In the summary/note/article", followed by "…context with the **match**…".
    - "Collections" chips whose names match.
    - "No matches."

**Search field:** iOS 26 places it at the bottom; the tab bar collapses to a circle.
- Use `.searchable(text:tokens:placement:prompt:token:)` with prompt "Search links, #tags…".
- The parser turns recognised operators typed in the field into tokens (`06-query-language.md`).

**Behaviour:**
- Search runs on device over `LibraryStore` and is debounced by 120 ms.
- Results show the first 50; "Show all {n} matches" pushes `Route.filter(query)`.

## S14 · Sort Unsorted (triage, new in B)

**Layout:**
- Nav: back · "Sort Unsorted" with "{i} of {total}" (SF) · **Done** (glass).
- A 4 pt progress bar (lime).
- Suggestion pill (periwinkle .18): "✦ Looks like **{collection}**".
- `SwipeCardStack`: hero, "domain · meta · saved from {source}", title, excerpt, tag pills.
  - Right stamp: the collection name in signal; left stamp: TRASH in ink.
- "Or:" chips for 3 other collections.
- Bottom row: a 60 pt ink trash circle · glass **Later** · signal **{collection} →** (fills the remaining width).

**Behaviour:**
- Swipe right files the link into the suggestion; left moves it to Trash; Later skips it for this session.
- Each action gets a toast with Undo and logs a signal (move/kill/keep).
- Suggestion source: `LibraryStore.suggestedCollection(for:)`:
  - the collection whose links share the most tags with this link, ties broken by domain overlap;
  - else none, in which case the button reads **Choose a collection** and opens the Move sheet.
  - **BACKEND (later):** a server-side suggestion per inbox link.

**Done state:** a lime check disc, "Unsorted is clear", "Everything has a home. New links will land here again until you sort them.", **Back to library**.

---

## S15 · Reader (`Route.link` for articles, videos and recipes)

**Which layout** (CONTEXT.md § Link detail) depends on the plan, `store.isPro`:
- **Pro:** a template per content type. A product with product data opens S16. Articles, videos and recipes open this
  screen with their template block (below).
- **Free:** the generic layout for every type, products included: this screen without the template blocks, plus the
  upsell line.

Notes and images keep their own screens on both plans.

**Layout:**
- A full-bleed stretchy hero, h400, that scales on overscroll. Image, or HeroFallback, under the black reader scrim.
- Bottom-left on the hero: the eyebrow "{domain} · {n} min read" ("{domain} · Video", "{domain} · Recipe"), then the
  title `readerTitle` in white.
- Floating at y=62: a back button (glass on dark), and a capsule with ★ (favourite toggle, signal when on) and ⋯
  (the S7 menu items + Add to collection).
- Body, padding 20/24:
  - A chip row: collection chip (dot, name, chevron; opens the Move sheet) · tag chips (each opens `Route.filter(#tag)`) · "Saved {date}".
  - A note card when a note exists (lime .22 fill, pencil icon, 14 pt text). Tapping it edits the note in place,
    in a `TextField(axis: .vertical)`. It saves on submit or blur, with the toast "Note saved".
  - Article text, 17 pt, line height 1.65, ink .85, paragraph spacing 22.
    - Rendered from `articleText` blocks in a `UITextView` wrapper so the edit menu gets a **Highlight** action (`07-ios-native.md`).
    - Highlights show with a lime .60 background.
    - If fewer than 40 words of real prose (paragraphs of 8+ words), show the excerpt plus a notice: "The site wouldn't give up the full page, so this is the summary only. Open the original to read the rest."
  - "Also in {collection}" with **See all**: a horizontal scroll of 150-wide mini cards (hero 64).
- A bottom glass toolbar (no tab bar): Note · Highlight (adds a highlight on the current selection, or shows a tip
  explaining how) · Share, then a signal capsule **Open ↗** (SFSafariViewController, or Safari, per Settings).

**Video variant:** a 190 pt thumbnail with a 56 pt play disc that opens the original, then the description and
"Video — open the original to watch. AnyLink stores the description and thumbnail only."

**Broken link:** a slate "Gone" chip in the chip row. Open still works.

**Article template (Pro):** between the note card and the article text:
- A byline (SF 13, ink .55): "By {author} · {date}", either part alone when only one is known, hidden when neither is.
  The date is abbreviated: "29 Sep 2026".
- A summary card (ink .06, r16, padding 14) when the article text shows in full: the eyebrow "SUMMARY", then the
  excerpt (`lead`, ink .85). With less text the excerpt already is the body, so the card is hidden.

**Video template (Pro):** for a YouTube or Vimeo video it replaces the video variant:
- A 16:9 card (r19) with the thumbnail and a 56 pt play disc. Tapping it loads the privacy-enhanced player in its
  place (`youtube-nocookie.com`, or Vimeo with `dnt=1`) in a `WKWebView` that keeps no cookies, and the video starts.
  Nothing loads from the video site before the tap.
- "{channel} · {duration}" (SF 13, ink .55), either part alone, then the description.
- A video from any other site keeps the video variant, with the channel line when it's known.
- VoiceOver: the disc is "Play video", the loaded player is "Video player".

**Recipe template (Pro):** in place of the article text, when the page had a recipe card:
- Time chips (ink .06 capsules, `chip`): "Prep {t}" · "Cook {t}" · "Total {t}" · "Makes {yield}", only what the page
  gave. {t} reads "45 min", "1 h" or "1 h 15 min".
- "Ingredients" (`rowTitle`), then a checklist. Each row is a button at least 44 pt high: a circle (ink .25 stroke)
  that becomes a lime disc with a check, then the ingredient (17 pt). A ticked row dims to ink .45 and is struck
  through. Ticks last while the screen is open and aren't saved.
  - VoiceOver: each row reads the ingredient, with the Selected trait once ticked, and the hint "Ticks it off".
- "Steps" (`rowTitle`), then numbered rows: a 26 pt ink disc with the number in `onInk`, then the step (17 pt, ink .85).
- No ingredients and no steps (the page had no recipe card): the article text, as for an article.

**Generic layout (Free):** this screen without the template blocks.
- Articles: the article text, or the excerpt plus the notice.
- Recipes and products: the article text when it has real prose, otherwise the excerpt, without the notice.
- Videos: the video variant.
- The last thing in the body is a `Notice` with the upsell line for the type:
  - article: "Pro adds the summary, the author and the date here."
  - video: "Pro plays the video right here."
  - recipe: "Pro turns this into a recipe: ingredients to tick off, numbered steps and the times."
  - product: "Pro tracks this price for you and charts its history."
- Tapping the line opens the paywall (S19); on web, the Pro dialog.

**States (previews, light and dark):** Article, Video, Recipe and Product, each for Pro and for Free; Summary only;
Large type.

## S16 · Product (`Route.link` with `contentType == .product`, Pro)

Free accounts see the generic layout (S15) instead.

**Layout:**
- Floating back and ⋯ buttons.
- An image card (white, r28, h260, product image shadow).
- Retailer row: a 20 pt retailer badge (`retailerColor`, initial), the domain, and on the right an In stock chip
  (green .14 + dot) or "Out of stock" (ink .06).
- Title `productTitle`. Price `price`, with a lime pill "−{n}% since saved" computed from `priceHistory.first`
  vs the latest snapshot (hidden when ≤ 0). Under it, a signal pill "Under your price" while the latest price is at or
  under the alert threshold.
- Meta (SF 13): "Was {first} when you saved it on {date} · {rating} ★ ({reviews})", omitting parts that are missing.
- **Price** card:
  - Range picker 1M · 3M · All.
  - Swift Charts: `LineMark` + `PointMark` (periwinkle, 3 pt, emphasised last point), a dashed `RuleMark` at the
    alert threshold (signal) labelled "Alert ₴50,000", x labels at the start and end.
  - With fewer than 2 snapshots, show "Checked twice daily — history will show up after the next check." instead.
  - "Tell me under": a currency prefix and a decimal-pad field, saved on submit or blur (`PUT /api/links/{id}/price-alert`).
  - "Checked twice a day · last check {relative}".
- "Specs AnyLink pulled · {n}": up to 3 rows, then "Show all {total}" when there are more. Hidden when there are none.
- Bottom: a glass capsule with ★ and Share, then a signal **Open on {retailer}**.

## S17 · Trash (`Route.trash`)

**Layout:**
- Back button; **Empty** (red, glass) on the right when there are items.
- Large title "Trash", then "{n} links · they stay here until you delete them".
- `List` grouped by deletion day (Today · Yesterday · weekday · date). Rows have a thumb at .8 opacity, the title and
  "from {collection} · {relative time}".
- Swipe actions: leading **Restore** (lime, `arrow.uturn.backward`), trailing **Delete** (destructive).

**Confirmations:**
- Delete: "Delete forever?" / "This link and its saved image are removed for good."
- Empty: "Empty Trash?" / "{n} links will be deleted for good." / **Empty Trash**

**Empty state:** "Nothing here. Deleted links land in Trash until you empty it."

## S18 · Settings (`Route.settings`, pushed from the avatar)

**Layout:**
- An account card: avatar 52, "Your account", "Apple ID · {n} links · synced {relative}".
- **AnyLink Pro** (every library; a local library has no plan, so it reads Free):
  - "AnyLink Pro", with the plan on the right: "Pro" or "Free". On Free it opens the paywall (S19).
  - "Sync with web", with "On" on the right for Pro. On Free it shows "Pro" and opens the paywall.
  - "Manage Subscription" (Pro only) → `manageSubscriptionsSheet`.
- **Capture**:
  - Share sheet (opens a tip explaining how to pin AnyLink)
  - Siri & Shortcuts — "“Save to AnyLink”" (`ShortcutsLink` / opens Shortcuts)
  - Clipboard suggestions (toggle; when off, the accessory never shows the clipboard state)
  - New links go to — Unsorted (picker)
- **Five saves**: Weekly reminder (toggle, off by default). On, it shows Day of the week and Time (Sunday 10:00 until
  changed). iOS asks about notifications when it's turned on; refused, the toggle goes back off with a toast.
- **Appearance**: three thumbnails (System / Light / Dark) → `.preferredColorScheme`, stored in `@AppStorage`.
- **Reading**: "Open links in" (AnyLink | Safari) · Show tips again (`Tips.resetDatastore()`).
- **Your library** (signed in only): **Export library** (`square.and.arrow.up`) asks for a format in a confirmation
  dialog: "Bookmarks (HTML)", "Everything (JSON)" or "Spreadsheet (CSV)". Not a `Menu`: in a List, a Menu cuts its
  label to two lines at the largest text sizes. Picking one downloads the file (`GET /api/v1/export`).
  - States: ready; preparing (the row reads "Preparing your file…" with a spinner and can't be tapped); free.
  - When the file is ready, the Files save sheet opens with `anylink-{date}.{ext}`.
  - Pro only. On a free account the footer reads "Export is a Pro feature."; tapping it, or picking a format, opens
    the paywall (S19). On web the buttons and the footer open the Pro dialog.
  - Offline shows `error.exportOffline`; anything else, `error.generic`.
- Sign out: opens S1. A session that ends by itself doesn't.
- **Delete account…**: confirmation "Delete your account?" / "Your library, collections and notes are
  deleted from every device. This can't be undone. Deleting your account doesn't stop App Store billing: cancel a Pro
  subscription in Settings → Apple Account → Subscriptions." Required by the App Store (guideline 5.1.1(v)), so it
  shows whenever someone is signed in, on a local library too (below).
  - A server library leaves nothing behind: the backup the upgrade kept here (S20) and the files of saved images go too, so
    after S1's Not now the library is empty. Another iPhone on the account keeps its own backup.
  - One confirmation, and nothing else to answer: an account that signs in with Apple isn't asked to do it again.
  - While it's deleted, the row has a spinner, and neither it nor Sign out can be tapped. Then S1 opens.
  - The server ends the Sign in with Apple grant with what it kept from S1. Without that (they signed in before 1.0
    build 12, or on the web), the account is still deleted, and AnyLink stays listed in Settings → Apple Account → Sign
    in with Apple.
- Footer: version and build.

**Local library** (signed out, or signed in on Free: `LibraryMode.local`, ADR 0002 and 0003):
- The account card reads "Your library" (or the email when signed in) and "{n} links".
  - Signed out, the card ends with **Sign in** (footnote semibold), and the whole card is the button that opens S1
    as a sheet.
- While iCloud sync is parked: a **Stored on this iPhone** row (`iphone`) under the account card, with the footer
  `settings.onThisIPhone` "Deleting AnyLink deletes this library. With AnyLink Pro, it's kept in your account and syncs
  with the web."
- With iCloud sync on: an **iCloud sync** row (`icloud`) in its place, which shows "On" or "Off" on the right, and nothing while it checks
  (`CKContainer.accountStatus()`, asked each time Settings appears). Its footer:
  - On: `settings.icloudOn` "Your library syncs between your Apple devices through iCloud. AnyLink's server never
    stores it."
  - Off (no iCloud account, restricted, or iCloud can't be reached): `settings.icloudOff` "iCloud isn't available, so
    saves stay on this iPhone. Sign in to iCloud in the Settings app to sync your other devices."
- Hidden: Name on shared collections. Your library (Export, with its Pro footer), Sign out and **Delete account…**
  show only when signed in.
- **Delete account…** on a local library deletes the account and its web library on the server, then signs out, opens S1
  and stays on this library: it belongs to the device, not the account. Its confirmation: "Delete your account?" / "Your
  AnyLink account and its web library are deleted. The library on this iPhone stays. Deleting your account doesn't
  stop App Store billing: cancel a Pro subscription in Settings → Apple Account → Subscriptions."
- After Pro ends (S20) the app is on this local library again, still signed in: the card shows the email, and Sign out
  and Delete account… stay.

**States:** server library · local, signed out · local, signed in on Free (and after a lapse) · iCloud on · iCloud
off · iCloud checking.

## S19 · Paywall (`SheetRoute.paywall`)

Pro is sold only here (`docs/adr/0002`). It opens from any Pro refusal (`AppError.proRequired`: turning on sharing,
setting a price alert or exporting on Free), from the generic layout's upsell line (S15), and from Settings › AnyLink
Pro and Sync with web.

**Layout** (a large sheet, Close in the toolbar):
- Eyebrow "AnyLink Pro", then the title "Your library on iPhone and the web".
- Benefits, one row each with a symbol:
  - "One library on your iPhone and the web"
  - "AI summaries and tags on every save"
  - "A second read in a full browser when a page won't load"
  - "Layouts for products, articles, videos and recipes"
  - "Price history and price alerts"
  - "Link health checks"
  - "Share links to your collections"
  - "Export as HTML, JSON or CSV"
- Two plan rows, a radio group with yearly preselected, each showing the product's `displayPrice`:
  - **Yearly** · "{price} a year"
  - **Monthly** · "{price} a month"
- **Continue** (signal, h52), then **Restore purchases** (plain).
- Fine print (footnote, ink .55): "Subscriptions renew automatically until you cancel in Settings › Apple Account ›
  Subscriptions."
- Links: "Terms of Use" (Apple's standard EULA, https://www.apple.com/legal/internet-services/itunes/dev/stdeula/) ·
  "Privacy Policy" (https://www.anylink.space/privacy-policy).

**States:**
- Loading: the plan rows show a progress view and Continue is disabled.
- Prices unavailable: "Couldn't load prices. Check your connection and try again." with **Try again**.
- Ready: yearly selected.
- Signed out: Continue and Restore open a sign-in sheet first: "Sign in to buy Pro" / "Pro belongs to your AnyLink
  account, so it works on the web too." and the Welcome sign-in buttons. Once signed in, the purchase goes on. An account
  that's already Pro switches to its server library (S1), which closes the sheet. A reinstalled app is signed out too,
  although the old session is still in the keychain.
- Buying: Continue shows progress and the sheet can't be swiped away.
- Confirming: "Confirming your purchase…" while the server records it.
- Pending: "Waiting for approval. Pro turns on as soon as the purchase is approved."
- Done: the sheet closes and the toast "You're on Pro" shows. A local library then moves to the server (S20).
- Failed: "The purchase didn't go through. Try again."
- Not confirmed: "Your purchase went through, but AnyLink couldn't confirm it yet. It tries again each time you open
  the app, or tap Restore purchases."
- Another account's (the server answers 409): "AnyLink Pro on this Apple Account belongs to another AnyLink account. Sign
  in to that account to use it." Once that account is deleted, Restore moves Pro to this one instead.
- Restoring: Restore shows progress. Nothing found: "No AnyLink Pro purchase on this Apple Account."

**Done when:** each StoreKit-configuration product turns the account Pro within seconds, Restore works on a fresh
install, and a Pro refusal anywhere opens this sheet instead of a toast.

**Web counterpart (the Pro dialog, `src/components/pro-dialog.tsx`):** web can't sell Pro, so it reuses this copy:
- Title "AnyLink Pro", then "Without Pro, everything you save stays on your iPhone. With AnyLink Pro, it syncs with the
  web and you can save here too.", the benefits above, and "Pro is sold in the AnyLink iOS app."
- "Get AnyLink on the App Store", linking to the App Store page. Until that page exists: "AnyLink for iPhone is
  coming to the App Store."
- Signed out, it ends with **Have Pro? Sign in**, which opens the sign-in dialog.
- It opens from every `{ ok: false, reason: "pro" }`. Without Pro it also opens from every way to add something (**Add**,
  N, ⌘V, ⌘S in search, a shared collection's **Save**), the share switch, the price alert, the export buttons and the
  generic layout's upsell line.
- Signed out, the first two saves still work, in that browser only. The third opens the dialog.
- Without Pro, an account's empty library reads "Your library is on your iPhone", with the first sentence above and
  **See what Pro adds**. New collection, Import links and the settings about saving aren't shown.
- After Pro ends, the web library stays open to read, edit, tidy and delete. Deleting a collection asks first, because it
  can't be undone.
- Web Settings › Account shows "Plan: Pro" with "Manage your subscription in the iOS app.", or "Plan: Free" with
  **See what Pro adds**, which opens the dialog.

---

## S20 · Moving your library (upgrade and lapse)

The app has two libraries (ADR 0002, ADR 0003): a local one on Free and the server one on Pro. When the plan changes, the
library moves (`CONTEXT.md`: Upgrade, Lapse), and nothing is deleted on either side.

**When:**
- **Upgrade**: the app is on a local library, someone is signed in, and the server says the account is Pro: after a
  purchase is confirmed (S19), after signing in (S1), and each time the app becomes active.
- **Lapse**: the app is on the server library and a refresh comes back `plan: free`. Every refresh checks, not only
  the first one after signing in.

**Upgrade layout** (full screen over the library, not a sheet, so it can follow the paywall closing):
- `Orbs(.sheet)` on canvas.
- Eyebrow "AnyLink Pro".
- Title (`sheetHero`): "Moving your library to AnyLink Pro…"
- A determinate progress bar, then "{done} of {total}" (footnote, ink .60). Before the count is known, an
  indeterminate spinner.
- Body (lead, ink .75): "Your links, collections, notes and highlights are joining your library on the web. This
  iPhone keeps its own copy too."

**Upgrade states:**
- Moving: as above. The library behind it can't be touched.
- Failed: the title becomes "Your library didn't finish moving" and the body "Check your connection and try again. It
  carries on where it stopped." Then **Try again** (signal, h52) and **Later** (plain). Later goes back to the
  local library; the move carries on the next time AnyLink opens.
- Done: the screen fades into the server library, and the toast `toast.upgraded` "Your library is on AnyLink Pro"
  shows if anything moved.

**Interactions:**
- A save the server refuses because Pro has just ended keeps its card on screen and waits as a `PendingSave` (S9). The
  refusal starts a refresh, which finds the lapse below, and the save lands in the local library.
- The move goes up in batches and remembers what arrived, so a kill or a lost connection carries on where it
  stopped. Sending something twice adds nothing: the server matches links by URL, and notes and images by the id they
  had here.
- The local library stays as it was, a backup, until the account is deleted here (S18). After the move, Settings shows the
  server library: Pro, Sync with web On.

**Lapse notice** (an alert, once per lapse):
- Title: "Pro has ended"
- Message: "Your library stays on this iPhone, and the web keeps its own copy. They stay separate until you go Pro
  again."
- **OK** (default) and **Get Pro again**, which opens the paywall (S19).
- Before it shows, the server library is copied into the local one, adding what this iPhone doesn't have and merging
  what it does (tags, highlights, notes). The account stays signed in, so web keeps working. Settings (S18) shows the
  local library on Free with the account's email.

**Done when:** buying Pro with a local library shows this screen and lands in the server library with everything in
it; killing the app mid-move and opening it again finishes the move; a lapse keeps every link on the iPhone and shows
the notice once.

---

## S21 · Five saves (`Route.five`, `anylink://five`)

A few links nobody has opened yet, one at a time. On iPhone and the web (`/five`), for every plan.

**Which five** (`FiveModel.pick`; `pickFive` in src/lib/organize.ts, same rule and same test ids): never opened, not
archived or in Trash, not a note or an image, not broken. The two newest, then three older ones that change every week
and are the same on both platforms. Opened (`openedAt`) means its page in the app or the original. Links opened before
this shipped count as not opened, so the copy never says "you haven't opened".

**Layout:** S14's: "Five saves" with "{i} of {total}", the lime bar, `SwipeCardStack` with the triage card, and a bottom row:
ink archive circle · glass **Later** · signal **Open**.

**Behaviour:**
- The five are picked when the screen opens. Open pushes `Route.link` and keeps the card, where Later now reads **Next**.
- Swipe left or the circle archives (toast with Undo); swipe right or Later/Next moves on, for this session.

**Done state:** "That's all for now", "Anything you left for later will come round again.", **Back to library**, and
**Remind me every week** while the reminder (S18) is off.

**Reminder:** one repeating local notification, "Time for five saves", that opens this screen. iPhone only: the web has no
push.

---

## Global copy catalogue (toasts and errors)

| Key | Text |
|---|---|
| toast.trash.one | Moved to Trash |
| toast.trash.many | {n} links moved to Trash |
| toast.moved | Moved to {collection} |
| toast.copied | Link copied |
| toast.copyFailed | Couldn't copy the link |
| toast.saved | Saved to {collection} |
| toast.savedEarly | Saved to {collection} — still reading the page |
| toast.restored | Restored to {collection} |
| toast.emptied | Trash emptied |
| toast.note | Note saved |
| toast.highlight | Highlighted |
| toast.filterSaved | Saved as a filter in Collections |
| toast.emptyRemoved | Removed {n} empty collections |
| error.offline | You're offline. Changes are saved and will sync when you're back. |
| error.exportOffline | You're offline. Export needs a connection. |
| error.generic | That didn't go through. Try again. |
| error.proRequired | That's a Pro feature. (Fallback only: a Pro refusal undoes the change and opens the paywall, S19.) |
| toast.pro | You're on Pro |
| share.paused | Paused while you're on Free: viewers get “not found”. Go Pro and this same link works again. Turning sharing off breaks it for good. (Share sheet footer when a free owner's collection still has its link.) |
| error.invalidURL | That doesn't look like a link — it should start with https:// |
| toast.signedInFree | Signed in. Without Pro, your library stays on this iPhone. (S1, after a free account signs in.) |
| settings.onThisIPhone | Deleting AnyLink deletes this library. With AnyLink Pro, it's kept in your account and syncs with the web. (S18, a local library while iCloud sync is parked.) |
| add.tooManyPreviews | Too many previews for now. You can still save this one, with the title guessed from the link. (Add sheet notice, when this iPhone has read as many pages as it may today.) |
| settings.icloudOn | Your library syncs between your Apple devices through iCloud. AnyLink's server never stores it. |
| settings.icloudOff | iCloud isn't available, so saves stay on this iPhone. Sign in to iCloud in the Settings app to sync your other devices. |
| share.local | Title and picture fill in when you open AnyLink. (S9 status line for a local library.) |
| toast.upgraded | Your library is on AnyLink Pro (S20, after the upgrade moved something.) |
