# Tuckii: features worth borrowing for AnyLink

Researched on 2026-12-26 from Tuckii's public pages and store listings, and from this repo at `ac007ed`. Tuckii's app was not
installed, so nothing about how it behaves on a phone is first-hand. SEO and the blog are covered separately.

How claims are marked:

- **Seen**: observed on a page, in a store listing, by using a web tool, or by reading or running AnyLink's code.
- **Claimed**: Tuckii says so, and it couldn't be checked from outside the app.
- **Inferred**: my conclusion.

## Summary

| Rank | Borrow | Why | Effort (iOS / web) | Plan |
| --- | --- | --- | --- | --- |
| 1 | Import from Raindrop and Pocket, tags included | CSV exports fail in AnyLink today, and tags are lost | S / S | As import is now |
| 2 | Bring back unopened saves, with a gentle reminder | AnyLink has nothing that brings people back | M / M | Free |
| 3 | Edit a saved link's title and picture | A bad title can't be fixed after saving | M / M | Free |
| 4 | Save several photos at once | The share sheet takes one image | M, then L / M, then L | Free |
| 5 | Remove more tracking codes from saved links | Instagram, TikTok, Amazon and X links keep them | S / S | Free |

**Build number 1 first.** It's the smallest, it repairs something that fails today, and it needs no new permission or
database change. Number 2 has the larger long-term value and should follow it.

All five can ship on both iOS and web. The one platform limit is in number 2: the web can't schedule a local
notification, so its reminder starts inside the app.

## What Tuckii is

- A bookmark app for iPhone, iPad, Mac (Apple silicon) and Android. No account, no ads. **Seen**:
  [App Store](https://apps.apple.com/us/app/id6776568114), [Google Play](https://play.google.com/store/apps/details?id=com.myCku.tuckii)
- Made by one person, Dane, who says Pocket's shutdown in 2025 prompted it. **Claimed**: [About](https://tuckii.app/about)
- For people who save on their phone from TikTok, Instagram and similar apps, then lose track of it. **Inferred** from the
  [homepage](https://tuckii.app/), which leads with those examples.
- Young and shipping quickly: Google Play release on Aug 9, 2026, and iOS 1.0.2 (Jul 17) to 1.7.3 (Dec 3). **Seen**

### Pricing (US, seen)

| | Tuckii | AnyLink |
| --- | --- | --- |
| Monthly | $4.99 | $2.99 |
| Yearly | $29.99 | $19.99 |
| Lifetime | $49.99 | Not sold in 1.0 |

Google Play shows only a range, $4.99 to $49.99. AnyLink's prices are in `docs/app-store-listing.md`.

- **Tuckii free:** links, collections, tags, search, sorting, Focus Mode, reminders, dark mode, bulk move and delete, and up
  to 10 saved images.
- **Tuckii Pro:** iCloud or Google Drive sync, sub-collections, full-collection sharing, sharing several links at once, backup,
  and unlimited images.
- Tags moved from Pro to free in 1.7 (Oct 28). **Seen** in the version history.

### Traction

- The US App Store shows 2 ratings (5.0) and no written reviews. Google Play shows 1,000+ downloads and no rating. **Seen**
- So there is no user feedback to learn from, and the feature list isn't proof of demand.
- The 31k monthly visits are the owner's figure and weren't verified. If they're right, much of that traffic isn't turning
  into ratings or Android installs. iOS downloads aren't public. **Inferred**

### Where Tuckii's pages disagree

- The FAQ says to pick Raindrop if you need a browser extension. The [privacy policy](https://tuckii.app/privacy), updated
  Dec 23, describes a free **Tuckii for Chrome** with its own library and Google Drive sync. It looks like an imminent or
  very recent launch (**inferred**). I found no store listing, and the Chrome Web Store doesn't open in the built-in browser.
- "Sync" runs only when you tap **Sync Now**, and iPhone and Android libraries stay separate.

## Feature comparison

Tuckii's column is claimed unless noted. Sources: [H](https://tuckii.app/) homepage and FAQ,
[P](https://tuckii.app/privacy) privacy, [I](https://tuckii.app/guides/save-multiple-images) images guide,
[S](https://tuckii.app/guides/select-multiple-saves) selection guide,
[A](https://apps.apple.com/us/app/id6776568114) App Store, [G](https://play.google.com/store/apps/details?id=com.myCku.tuckii) Google Play.

AnyLink's columns come from the code. On the web, a library needs Pro. A signed-out visitor gets a demo and two saves
(`src/lib/store.tsx`, `GUEST_LIMIT`).

| Feature | Tuckii | AnyLink iOS | AnyLink web |
| --- | --- | --- | --- |
| Save from the share sheet | Yes (H) | Yes, free. `ios/ShareExtension/` | Android, as an installed web app. `src/app/manifest.ts` |
| Choose title or collection while sharing | Both, plus pin (I) | Saves at once, then move or add a note; no title. `ios/ShareExtension/ShareView.swift` | Full form. `src/components/add-link-flow.tsx` |
| Screenshots and photos | Up to 20 in a save; 10 images free (I, A) | One image a save, no Pro limit found. `ios/project.yml` (`MaxCount: 1`) | One image. `src/components/capture-composers.tsx` |
| Search the words in a screenshot | No: name it or add a note (H) | Yes, read on the device. `LocalImages.text` in `ios/Packages/AnyLinkKit/Sources/Models/LocalImages.swift` | Yes, with AI on. `src/lib/describe-image.ts` |
| Collections | Yes; sub-collections are Pro (A) | Yes, one level | Yes, one level |
| Smart collections | Not mentioned | Yes. `ios/Packages/AnyLinkKit/Sources/QueryLanguage/` | Yes. `src/lib/search.ts` |
| Tags and notes | Yes, free (H, A) | Yes | Yes |
| Pins | Yes (I) | Two at most. `LocalAPITests.swift` (`pinLimitIsTwo`) | Two at most. `src/lib/types.ts` |
| Edit title | Yes, by the pencil in a store screenshot (A) | No. `LinkPatch` in `Models.swift` has no title | No action for it in `src/lib/db/actions.ts` |
| Change preview picture | Yes, free (A, 1.7.1) | No | No |
| Search scope | Titles, descriptions, URLs (A); title and note for images (H) | Those plus notes, tags and article text; field, flag and date filters | The same. `src/lib/search.ts` |
| Reader view and highlights | Not mentioned | Yes. `ios/AnyLink/Features/Link/ReaderView.swift` | Yes. `src/components/reader-panel.tsx` |
| Swipe deck | Focus Mode: unseen saves, open or skip (H) | Sort Unsorted: **files** links. `ios/AnyLink/Features/Triage/TriageView.swift` | The same. `src/app/triage/page.tsx` |
| Track unseen saves | Yes, "new" badges in screenshots (A) | No such field | No such field in `src/lib/db/schema.ts` |
| Reminders | Yes, free, can be turned off (H) | None: no notification code. An Unsorted widget shows a count | None |
| Bulk actions | Move, delete; share is Pro (S) | Move, tag, archive, trash. `ios/AnyLink/Shared/LinkListRow.swift` | The same. `src/components/bulk-action-bar.tsx` |
| Undo a delete | No, permanent (S) | Trash and undo | Trash and undo. `src/app/trash/page.tsx` |
| Import | Pocket, Raindrop, browsers, CSV, HTML, JSON (H) | Browser HTML, Safari zip, Telegram, WhatsApp, text. `ImportParsers.swift` | The same, with Pro. `src/lib/import/parse.ts` |
| Import clean-up | Not mentioned | Dead-link check and grouping | The same. `src/app/start/page.tsx` |
| Export | JSON backup, Pro (P) | HTML, JSON, CSV, Pro. `ExportSection.swift` | The same. `src/lib/export.ts` |
| Sync | Manual, Pro, own cloud (P) | Automatic with the web, Pro | Automatic with iPhone, Pro |
| Share a collection | "Full-collection sharing", Pro; format not described (A) | Live web page, Pro | Live web page. `src/app/s/[token]/page.tsx` |
| AI summaries and tags | Not mentioned | Pro | Pro |
| Recipe, product, video, article layouts | Not mentioned | Pro. `TemplateViews.swift` | Pro |
| Price history | Not mentioned | Pro. `ProductView.swift` | Pro. `src/components/product-panel.tsx` |
| Sorting | Remembered per collection (H) | One remembered choice for the library | Resets when you leave. `src/components/collection-view.tsx` |
| Siri, Shortcuts, Spotlight, widgets | Not mentioned | Yes. `ios/AnyLink/Intents/`, `ios/Widgets/`, `Spotlight.swift` | Not applicable |
| Devices | iPhone, iPad, Mac, Android (A, G) | iPhone only. `ios/project.yml` | Any browser |
| Languages | 21 (A) | 14 | 14. `src/i18n/messages/` |

## What to borrow, ranked

Effort is relative. **S** touches a few existing files. **M** adds a screen or a stored field. **L** changes how saves are
stored. Every item also needs its new text in 13 translations.

### 1. Import from Raindrop and Pocket, tags included

**Value.** People who already have a library are the likeliest to switch, and Tuckii names both services on its homepage.

**What happens today (seen).** I ran small samples in each export's format through AnyLink's web parser:

| File | Result |
| --- | --- |
| Raindrop CSV | 0 links |
| Pocket CSV | 0 links |
| Raindrop HTML | Link, folder and date kept; tags and note lost |
| Pocket HTML | Link kept; tags and saved date lost |

The file pickers don't list CSV either (`src/app/start/page.tsx`, `OnboardingFlow.swift`). iOS has the same parser rules by
reading; I didn't run it. The samples were written by hand, so test with real exports.

**Where it plugs in.**
- Web: a CSV reader beside `parseBookmarks` in `src/lib/import/parse.ts`, chosen in `parseImportFile`. Add tags and a
  note to `ImportedLink`, and write them in `importLinks` (`src/lib/db/actions.ts`), which returns `tags: []` today.
- iOS: the same in `ImportParsers.swift` and `ImportItem`, then `LocalAPI`'s import.
- Allow `.csv` in both pickers, and inside zip files.

**Plan.** As now: free on iPhone, Pro on the web.

**Limit.** Pocket has closed, so only people who kept an export can use that part. Raindrop is the lasting reason.

### 2. Bring back unopened saves, with a gentle reminder

**Value.** This is Tuckii's best idea: it treats saving and forgetting as the real problem. AnyLink's swipe deck helps you
*file* links. Nothing helps you *use* them, and nothing prompts a return visit apart from the widgets.

**Make it AnyLink's own.** A short set, say five saves you haven't opened, mixing new and older ones: **Open**, **Archive** or
**Later**. A finite set feels lighter than a backlog. The number is a starting guess.

**Where it plugs in.**
- Store when a link was last opened. iOS: an optional field on `LinkItem`, which local libraries keep as JSON. Server: a new
  column on `links`, a migration, and the API types in `src/lib/ios-types.ts`.
- Treat everything saved before the update as already seen, or the first set is the whole library.
- iOS deck: reuse `SwipeCardStack` and the shape of `TriageModel`. Entry point: next to `UnsortedBanner` in `LibraryView.swift`.
- Web deck: share the card and gestures of `src/app/triage/page.tsx`. Entry point: next to the Unsorted link in
  `src/app/app/page.tsx`.
- iOS reminder: a local notification, off by default, with the day and time in `SettingsView.swift`. Ask for permission only when
  someone turns it on. Leave counts out of the text, because it's written ahead of time and would go stale.

**Platform limit.** A web page can't schedule a local notification. Start with a card in the library, and add web push only if
people ask. Push needs a service worker, stored subscriptions and a scheduled sender, and none of these exist.

**Plan.** Free. It keeps people using AnyLink, and it costs no server work for a local library.

### 3. Edit a saved link's title and picture

**Value.** Social links often arrive with a poor title or none. AnyLink lets you fix it while adding, but not afterwards, and
the share sheet has no title field. `ios/docs/todo.md` already lists the missing endpoint.

**Where it plugs in.**
- Start with the title. Add it to `LinkPatch`, `PendingOp.patch`, `LocalAPI`, `LiveAPI` and a new action in
  `src/lib/db/actions.ts`.
- Remember that it was edited, so a later crawl or `enrichLink` doesn't overwrite it.
- Add an Edit entry to the link menus: `LinkActions.swift` and `src/components/link-action-sheet.tsx`.
- Then the picture, reusing `LocalImages` on iOS and `src/lib/storage/upload-hero-image.ts` on the web.

**Plan.** Free. Charging to correct a title would look petty.

### 4. Save several photos at once

**Value.** Recipe steps, a trip, or a run of screenshots. The share extension declares one image at most, so AnyLink shouldn't be
offered when several are shared (**inferred** from `ios/project.yml`, not tried on a phone).

**Do it in two steps.**
1. **Each photo becomes its own save (M).** Raise the limit, loop over the images in `ShareViewController.swift` and
   `ShareSession.swift`, and allow several in `AddLinkSheet.swift` and `capture-composers.tsx`. Load them one at a time, because the
   extension has limited memory.
2. **One save holds several photos (L).** Only if step 1 gets used. A save has a single `heroImage`, and the local store holds one
   picture per record, so this reaches storage, upgrade, lapse, export and shared pages.

**Plan.** Free. AnyLink reads the words in every screenshot, which Tuckii doesn't claim, so this plays to a strength.

### 5. Remove more tracking codes from saved links

**Value.** Cleaner links to share, and fewer false duplicates. It's also the shared core of a link-cleaner page, below.

**What happens today (seen).** `cleanUrl` in `src/lib/crawler/url.ts` removes `utm_*`, `fbclid`, YouTube's `si` and others. It left
these in when I ran it: Instagram `igsh`, YouTube `pp`, TikTok `is_from_webapp`, `sender_device` and `web_id`, Amazon's `ref` path and search
codes, and X's `s` and `t`.

**Where it plugs in.** Add rules per site to `cleanUrl` and to `LibraryRules.trackingParams` on iOS, which must stay in step. They have
to be per site: `t` is a tracking code on X and the start time on YouTube. Build the list from each site's own links.

**Plan.** Free.

### Smaller ideas

- Remember the sort order for each collection. Web forgets it entirely today.
- Offer a title field in the iOS share sheet, once number 3 exists.
- Name the source apps people save from (TikTok, Instagram, Reddit) when explaining the share sheet.

## Are free web tools worth building?

**Yes, one or two as a test. Not a set of nine.**

**What Tuckii has (seen).** Nine tools at [/tools](https://tuckii.app/tools), five more than the footer lists: a link cleaner,
YouTube timestamps, YouTube thumbnails, an Amazon shortener, a bulk opener, a URL extractor, a bookmarks converter, a Google
Drive direct link, and a URL decoder. Each has a tool, long instructions, an FAQ and app download buttons.

I ran the [link cleaner](https://tuckii.app/tools/link-cleaner)'s built-in example. It cleaned three links correctly and made no
network requests, which fits its privacy promise. For the other tools I read the pages only.

**What isn't known.** Whether the tools bring traffic or installs. Nothing public shows it, and the ratings suggest installs are
modest. The sibling session's SEO findings may help.

| Tool | Fit for AnyLink | Verdict |
| --- | --- | --- |
| Bookmark file viewer and converter | Best: visitors are moving a library. Reuses `parseImportBytes`, `toBookmarksHtml` and `toCsv`, which can run in the browser | Build first, after import (number 1) |
| [Link cleaner](https://tuckii.app/tools/link-cleaner) | Good: reuses `cleanUrl` after number 5 | Build second |
| [URL extractor](https://tuckii.app/tools/url-extractor) | Fair: `parseText` does most of it, but visitors have a one-off task | Only if the first two work |
| [Bulk opener](https://tuckii.app/tools/open-multiple-urls) | Weak: pop-up blockers get in the way, as its own page explains | Skip |
| [YouTube timestamp](https://tuckii.app/tools/youtube-timestamp-link) | Weak: YouTube already does it | Skip |

- **Wait for the App Store listing.** `APP_STORE_URL` in `src/lib/pro.ts` is still null, and saving on the web needs Pro, so a tool page
  would have nowhere to send people.
- **A dead-link checker would be more distinctive**, since `src/lib/crawler/check-link.ts` exists. But it makes requests from
  AnyLink's server for anonymous visitors, so it needs limits against abuse. Consider it later.
- These pages are web-only by nature. The features behind them, import and link cleaning, ship on both platforms.

## What to skip

| Feature | Why |
| --- | --- |
| Sub-collections | One level plus tags and smart collections covers it, and nesting complicates every picker, share and import |
| Sync through iCloud or Google Drive | Pro already syncs automatically with the web; iCloud sync is parked on purpose |
| Manual "Sync Now" | A step backwards from automatic sync |
| A cap on free images | Local images cost nothing to host, and generosity is an easy comparison to win |
| Permanent bulk delete | Trash and undo are safer |
| Custom home headline | Decoration |
| Android app | Too large for what this research shows; the web app already takes shares on Android |
| iPad and Mac apps | Already planned as phase 14 in `ios/docs/todo.md`; nothing here makes it more urgent |
| Lifetime purchase | A pricing decision, not a feature; revisit once there are subscription numbers |

## What AnyLink already does better

"Not mentioned" by Tuckii isn't proof of absence, so state AnyLink's strengths rather than Tuckii's gaps.

1. **Finds the words inside things.** Search covers article text and the words in screenshots. Tuckii tells people to name a
   screenshot so search can find it.
2. **Reads the page.** Reader view, highlights and reading time, plus recipe, product, video and article layouts with Pro.
3. **One library on iPhone and the web.** It syncs on its own, and any computer with a browser can open it.
4. **Shared collections are live web pages.** Viewers need no app or account.
5. **Import tidies up.** It flags dead links and groups the rest. It also reads Telegram and WhatsApp exports.
6. **Mistakes are recoverable.** Tuckii's guide says deleted saves can't be brought back.
7. **Costs less.** $2.99 against $4.99 a month, and $19.99 against $29.99 a year.

A line in AnyLink's voice: *"Find it by what it says, not what you named it."*

**Don't compete on** "no account" or "private": both apps offer it for free, and Tuckii's Pro also avoids an account while AnyLink's needs
one. Don't claim import from "any app" until number 1 ships.

## Found along the way: price alerts don't alert

Not a Tuckii feature, but it affects something AnyLink sells.

- The paywall lists "Price history and price alerts" (`PaywallView.swift`, `src/lib/pro.ts`), and the product page says "Tell me under"
  on iOS and "Alert me under" on the web.
- `src/app/api/cron/price-check/route.ts` records prices but never compares them with the threshold or sends anything. No push,
  local notification or alert email code exists in the repo.
- What people get is a line on the iOS chart and a mark on the web product page, seen only if they open it.

Either send the alert or change the wording. Sending it on iOS needs push notifications, which is separate work from the
local reminder in number 2, although both can share the permission request and a settings section.

## Not checked

- Anything inside Tuckii's app: search quality, Focus Mode, reminder timing, import accuracy and sync.
- App Store reviews outside the US.
- AnyLink's behaviour on a device. The iOS findings come from reading the code.
