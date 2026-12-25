# App Store release 1.0: what's left, and the listing

The first section is the release checklist. The rest is the copy for App Store Connect, for you to approve or edit. The
voice follows `ios/docs/04-screens.md` and the landing page: short, plain, second person. Character counts are in
brackets, against Apple's limits.

## What's left for 1.0

**1.0 sells Pro** (decided 2026-12-25, `docs/adr/0003-without-pro-saves-stay-on-the-iphone.md`): $2.99 a month or $19.99 a
year. § Releasing Pro has the steps, and they come before the rest of step 12. The Chrome extension and iCloud sync stay
parked (§ Parked).

Do these in order. Steps marked *(Claude)* are code or deploys: ask for them.

1. [x] **Deploy the parked-Pro change** *(Claude)*. Until it's live, the server still treats new accounts as free.
2. [x] **Vercel → Production: set `APP_ATTEST_SECRET`**, then redeploy.
   - Use any long random string, e.g. from `openssl rand -base64 48`.
   - Without it, iPhones without an account can't check imported links or group them, and get a lower preview limit.
3. [x] **Apple Developer → Identifiers → `com.shaggspeare.anylink`:** turn on App Attest, iCloud (container
   `iCloud.com.shaggspeare.anylink`) and Push Notifications. Automatic signing may add them on the first device build.
4. [x] **App Store Connect: create the app record** for `com.shaggspeare.anylink`. A free app with no purchases needs
   no Paid Apps agreement, tax or banking.
5. [x] **CloudKit: parked** (decided 2026-12-23). 1.0 has no iCloud sync, so there's no schema to deploy. § Parked says
   how to bring it back.
6. [x] **Rewrite the privacy policy for parked Pro and parked iCloud** *(Claude; live since 2026-12-23)*.
   - What signing in adds is now described as "with an account", not "with Pro", and the purchases text is gone.
   - Its Chrome extension section stays, marked TODO: it's accurate for anyone who loads the extension.
7. [x] **Upload a new build from `main`, and attach it to version 1.0** *(Claude did it, 2026-12-23)*.
   - Build 9 is attached to 1.0: iPhone only, without iCloud sync. It's `main` at `5874850`. It replaced build 8.
   - It was uploaded with `xcodebuild` using the Apple account signed in to Xcode. The App Store Connect API key
     fails with an authentication error when it signs or provisions builds.
   - The project always builds as build 1. Set `manageAppVersionAndBuildNumber` to true in ExportOptions.plist, and
     the upload takes the next free number.
   - [ ] Run § TestFlight QA on build 9. You tried it on your iPhone and it works; the list itself isn't ticked off.
8. [x] **Refuse development App Attest keys in production** *(Claude did it; live since 2026-11-15)*.
   - Production now answers 403 `development-key` at registration and on every call from a development key. That
     includes keys registered earlier.
   - After the deploy, a Debug build on a real iPhone can't use production without an account. TestFlight builds
     still can.
9. [ ] **Finish the listing.** *(Claude)* entered these through the API on 2026-11-15, in English and the 13 app
   languages:
   - name, subtitle, description, keywords and promotional text;
   - the privacy policy, support and marketing URLs;
   - price Free, and the review notes.

   Already set by you: the categories. Done on 2026-12-23:
   - [x] **App Privacy** answers, from § App Privacy: published.
   - [x] **Copyright** and the App Review contact.
   - [x] **Age rating:** 16+ (17+ before iOS 26). Location sharing, dating and social media are answered no.
   - [x] **Availability:** 174 countries, all but China mainland.

   Left for you:
   - [x] **The content rights declaration:** "No third-party content" (your choice). AnyLink shows titles, images and
     text from the pages people save, so if App Review objects, change it under App Information.
   - [x] **iPad:** 1.0 is iPhone only, so no iPad screenshots.
   - [ ] **Screenshots:** 9 iPhone 6.7" ones are uploaded in English, and the other languages reuse them. Check they
     match build 9. They went in with the submission unchecked.
10. [x] **Create the demo account** for App Review on production, and enter it in App Store
    Connect → App Review Information. Its address can't receive mail, so its password can't be reset by email.
11. [x] **Submit.** Version 1.0 (build 9) went to App Review on 2026-12-23. It's released automatically once approved.
12. [ ] **Answer App Review's request of 2026-12-24 (Guideline 2.1)**, in this order. The text and the recording script
    are in `docs/app-review-reply.md`.
    - [x] Run `supabase/migrations/20261224000000_ai_consent.sql` on production. The new server code fails without it.
    - [x] Deploy *(Claude)*. It brings the AI question, the corrected privacy policy and complete account deletion.
    - [x] Run `supabase/migrations/20261224010000_apple_refresh_token.sql` on production, then deploy *(Claude)*. Signing
      in with Apple fills that column, and deleting an account uses it.
    - [x] Upload build 12 and attach it to 1.0 *(Claude)*. Build 11 asked people to sign in with Apple again to delete
      their account, and then didn't open the sign-in page.
    - [x] Vercel → Production: set `APPLE_SIGN_IN_KEY` and `APPLE_SIGN_IN_KEY_ID` (`docs/auth-setup.md` § 7), then
      redeploy. The first try, on 2026-12-24, used an App Store Connect API key, and Apple refused it.
    - [x] On a real iPhone, with build 12: sign in with Apple, delete the account, and check that the sign-in page opens
      and AnyLink is gone from Settings → Apple Account → Sign in with Apple.
    - [x] Sign in to the demo account, and save an article, a recipe and a product. AI is already allowed there.
    - [x] Upload build 13 and attach it to 1.0 *(Claude)*. Build 12 lost GIFs shared while signed out, got stuck on ones too
      big to upload, and cut them off on their own page.
    - [x] Upload build 14, the first one that sells Pro, and attach it to 1.0 *(Claude)*.
    - [x] Upload build 15 and attach it to 1.0 *(Claude, 2026-12-25)*. In build 14, deleting an account with Pro leaves the
      library from before Pro on the iPhone, although the app says it's deleted from every device.
    - [x] Upload build 16 and attach it to 1.0 *(Claude, 2026-12-25)*. In build 15, a reinstalled app buys and restores Pro
      without asking to sign in, for the account from before.
    - [x] Upload build 17 and attach it to 1.0 *(Claude, 2026-12-25)*. In build 16, New link can open a black screen on
      iOS 27, and the page of an image that's still uploading says "This link is gone" once it's saved.
    - [x] Upload build 18 and attach it to 1.0 *(Claude, 2026-12-25)*. It's build 17 with the new icon.
    - [x] § Releasing Pro, up to the submission.
    - [ ] On a real iPhone, with build 17 or later: share a GIF of about 20 MB from another app, and check that it's in
      the library.
    - [x] Record the video: two recordings of build 17, joined. Pro turns on in it without Apple's payment sheet, and it
      doesn't show signing in to an existing account.
    - [ ] After recording, check Supabase's email settings against `docs/auth-setup.md`.
    - [x] Send the reply with the video attached *(Claude, 2026-12-25)*.
13. [ ] **Once the app is live:** set `APP_STORE_URL` in `src/lib/pro.ts` to
    `https://apps.apple.com/app/id6821579363`, and deploy *(Claude)*. "Get the iPhone app"
    on the landing page then goes to the App Store. Its pricing section shows too, once Pro is live on the server.

### TestFlight QA without Pro (builds 9 to 13, about 30 minutes)

With Pro on, run `docs/pro-qa.md` instead. On a real iPhone, with the TestFlight build:
- [ ] A fresh install has no sign-in wall, and Profile has no AnyLink Pro section.
- [ ] Save three links from Safari's share sheet. Each gets a title, an image and a reading time.
- [ ] Without an account, Profile says "Stored on this iPhone", and links saved before the update are still there.
- [ ] Import Safari bookmarks. The links are grouped into collections, and dead ones are flagged.
- [ ] Without an account, try to share a collection. Sign in should open.
- [ ] Sign in with Apple:
  - It shows "Moving your library to your account…", then "Your library now syncs with the web".
  - anylink.space shows the same library, with no duplicates.
- [ ] Signed in, save a new link. It gets an AI summary and tags.
- [ ] Recipe, video, article and product pages show their own layouts, and a price alert can be set.
- [ ] Share a collection, and open the link in a private browser window.
- [ ] Export HTML, JSON and CSV from Profile.
- [ ] Sign out: the iPhone library comes back.
- [ ] Sign in with an email account, then delete it from Profile.
- [ ] On the web, Settings shows no plan line and the landing page has no pricing section.

### Releasing Pro

Two switches turn Pro on, and both are on it now: `PRO_FOR_EVERYONE` in `src/lib/plan.ts` for the server and the web, and
`AppConfig.proForEveryone` in `ios/AnyLink/App/AppConfig.swift` for iOS. `true` parks Pro again.

**The server and the build have to change together.** Builds 9 to 13 think every account has Pro. Once the server has Pro
on, they move a signed-in account without Pro back to a library on the iPhone, say "Pro has ended", and can't sell Pro. The
server has had Pro on since 2026-12-25, so everyone testing needs build 14 or later.

Steps marked *(you)* can't be done for you.

1. [x] App Store Connect → Business: the Paid Apps agreement, the bank account and both tax forms are active (seen on
   2026-12-25). The Small Business Program, which lowers Apple's share, is a separate form *(you)*.
2. [x] The two products from § In-app purchases (2026-12-25).
3. [x] The V2 notification URL for production and sandbox (2026-12-25):
   `https://www.anylink.space/api/billing/apple/notifications`.
4. [x] Vercel → Production: `APPLE_APP_ID` = `6821579363` (2026-12-25). Without it, real purchases are refused.
5. [ ] *(you)* Sign in to a sandbox tester on your iPhone (`docs/pro-qa.md` § Before you start). App Store Connect has two;
   the US one shows prices in dollars.
6. [x] The App Review demo account has Pro without an expiry (2026-12-25). Any other account made since 2026-11-02 stays
   `free`: it saves on the iPhone only, and can still open, edit and delete what it has on the web. To grandfather more
   of them, write a migration like `20261102000000_grandfather_pro.sql`.
7. [x] Deploy, and upload a build with Pro on *(Claude, 2026-12-25: `83e80a9`, build 14; `8b9592b`, build 15; `b474ace`,
   build 16; `204b48a`, build 17; then `c1fe58c`, build 18)*.
8. [ ] *(you)* Run `docs/pro-qa.md` on the build App Review gets. Buying works: on 2026-12-25 a Pro Monthly purchase in build 15
   reached the server from Apple and from the iPhone, and the library moved to the account without duplicates. Still to try:
   Restore on a new account, after deleting the one that bought Pro.
9. [x] The listing in all 14 languages, the App Privacy answer about purchases, the review notes, and the reply in
   `docs/app-review-reply.md` *(Claude, 2026-12-25)*.
10. [x] Submit the build together with the products, because the first ones are reviewed with an app version *(Claude,
    2026-12-25)*. The version, the group "AnyLink Pro" and both products go in the same submission: on each product, Add
    for Review.

### Parked

**iCloud sync.** A library without an account stays on its iPhone. To bring sync back:
- Make `AppConfig.iCloudSync` `true`, and uncomment the iCloud lines in `ios/project.yml`.
- Deploy the CloudKit schema to Production first: `docs/pro-qa.md` § Before the TestFlight run. As of 2026-12-23, neither
  Development nor Production has the app's record types.
- Put iCloud back in the privacy policy, the listing (14 languages) and the review notes.

**Chrome extension.** It's marked TODO in `extension/README.md`. To ship it:
- Add the Supabase redirect URLs.
- Create the Chrome Web Store listing.
- Run the checks in `docs/pro-progress.md` § Phase 8.

## Name and subtitle

| Field | Text | Count |
| --- | --- | --- |
| Name | AnyLink: Bookmark Manager | 25 of 30 |
| Subtitle | Save links. We read the rest. | 29 of 30 |

The tagline "Paste anything. We read the rest." is 33 characters, too long for the subtitle. If the name is taken, try
"AnyLink: Save Links for Later" (29). Apple searches the name, subtitle and keywords together, so the keywords below
don't repeat their words.

## Promotional text

Shown above the description. It can change without a new build.

> Save any link from any app. AnyLink reads the page, files it in a collection and keeps it easy to find. Free on
> iPhone, with no account needed.

(143 of 170)

## Description

```
Paste anything. We read the rest.

AnyLink is a library for the links you save. Share a link from any app, and it's filed before the sheet closes, with its title, image and reading time. Your saves stop being a pile and become a library you'll actually browse.

SAVE FROM ANYWHERE
• Share to AnyLink from Safari or any app, or paste a link you copied
• Save with Siri and Shortcuts, and see your latest saves in widgets
• Bring in your Safari bookmarks, another browser's export, Telegram Saved Messages, a WhatsApp chat or any text with links. AnyLink groups them into collections and flags the links that are gone.

ORGANISE
• Collections, tags, notes, images and highlights
• Sort Unsorted with a swipe
• Trash keeps your mistakes recoverable

FIND
• One search for everything, including the text inside articles
• Save the searches you repeat as smart collections
• Find your saves from Spotlight

READ
• A clean reader view, without the clutter

FREE, WITH NO ACCOUNT
Your library lives on your iPhone. It isn't stored on our servers.

ANYLINK PRO
One library on your iPhone and the web, always in sync, and more:
• AI summaries and tags on every save
• A second read in a full browser when a page won't load
• Layouts for products, articles, videos and recipes
• Price history and price alerts
• Link health checks
• Share links to your collections
• Export as HTML, JSON or CSV

Pro is a monthly or yearly subscription. It renews automatically until you cancel in Settings › Apple Account › Subscriptions.

Terms of Use: https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Privacy Policy: https://www.anylink.space/privacy-policy
```

(1,650 of 4,000.) Apple asks for the Terms of Use link whenever an app sells subscriptions, so keep the last two lines.
Prices aren't in the text, because they differ by country and the App Store shows them.

## Keywords

```
later,reader,collection,organizer,article,recipe,price,tracker,wishlist,notes,highlight,clipper,web
```

(99 of 100.) Commas without spaces, singular words (the App Store matches plurals), and no competitor or Apple names.
"read" in the subtitle and "later" here together cover "read later".

## What's New in 1.0

```
The first App Store release of AnyLink.
• Save links from any app, with their title, image and reading time
• A free library on your iPhone, with no account
• AnyLink Pro: one library on your iPhone and the web, with AI summaries, layouts for products, articles, videos and recipes, price alerts, share links and export
```

If App Store Connect doesn't show this field for a first version, use the text as TestFlight's "What to Test".

## App Privacy ("nutrition label")

From the code with Pro on (2026-12-25). The privacy policy (`src/app/privacy-policy/page.tsx`) says the same in longer form.

**Do you or your third-party partners collect data from this app?** Yes.

**Tracking:** none. Nothing is used to track people across other companies' apps or websites, and nothing goes to data
brokers or ad networks. Answer "No" to every "used for tracking" question.

| Category | Data type | Linked to the user | Purpose | What it is in AnyLink |
| --- | --- | --- | --- | --- |
| Contact Info | Email Address | Yes | App Functionality | The account's sign-in email |
| Contact Info | Name | Yes | App Functionality | The name Apple or Google may share at sign-in, and the display name on shared collections |
| User Content | Photos or Videos | Yes | App Functionality | Images saved to a Pro library on the server |
| User Content | Emails or Text Messages | Yes | App Functionality | A Telegram or WhatsApp import keeps the words around each link (`links.import_meta`) |
| User Content | Other User Content | Yes | App Functionality | Links, notes, highlights, tags and collections in a server library; page text and titles sent for previews, link checks and AI grouping |
| Identifiers | User ID | Yes | App Functionality | The account id, also sent to Apple as the purchase's `appAccountToken` |
| Identifiers | Device ID | No | App Functionality | The App Attest key id of an install without an account (`app_attest_keys`), used against abuse |
| Purchases | Purchase History | Yes | App Functionality | The plan, the Pro product, Apple's purchase number, its expiry and refunds (`users.plan*`) |
| Usage Data | Product Interaction | Yes | Product Personalization | `user_signals`: moves, and accepted or changed groupings, plus onboarding answers, kept to improve grouping |

Not collected: health, financial info (Apple takes the payment), location, sensitive info, contacts, browsing
history, search history, diagnostics, and any other data. The app has no analytics or crash-reporting SDK.

Judgment calls, so you can decide differently:
- **Emails or Text Messages** is the cautious reading of chat imports. If you'd rather count them as Other User
  Content, drop that row.
- **Browsing History** is left out: AnyLink stores links people choose to save, not pages they visit.
- **A local library isn't collected.** It stays on the user's iPhone. Calls from local libraries (previews, link checks, grouping) store nothing, but the same data types are
  collected from accounts, so they're declared once, as linked.

## App Review notes

Until the reply in `docs/app-review-reply.md` has its video link and replaces them, the notes say this. The demo account's
email and password are only in the sign-in fields there. It has Pro without an expiry, so the reviewer sees everything.

```
AnyLink works without an account: add a link with the + button, or share one to AnyLink from Safari. That library stays on the iPhone.

AnyLink Pro is the in-app purchase. It keeps the library in the user's AnyLink account, so the same library is on the iPhone and on the web at https://www.anylink.space. Without Pro, people save in the iPhone app only.
• Open the paywall from the Profile tab › AnyLink Pro. Without Pro, it also opens when you turn on sharing for a collection, or tap the line about Pro under a saved article, video, recipe or product.
• Products: Pro Monthly and Pro Yearly, both auto-renewable, in the group "AnyLink Pro". Restore purchases is on the paywall.
• Buying needs an account, so the paywall asks you to sign in first. The demo account already has Pro. To try buying, use Sign in with Apple or a new email account.
• The account turns Pro within a few seconds of buying, and the library moves into it. To see it on the web, sign in there with the same account.

Delete account is in the Profile tab when signed in.
```

## In-app purchases

Created on 2026-12-25 in the subscription group **AnyLink Pro**, which is shown with the app name **AnyLink**. Both are at
the same level, so changing between them is neither an upgrade nor a downgrade. Family Sharing is off, and businesses and
schools can't buy them for groups.

| Product id | Type | Name | Description |
| --- | --- | --- | --- |
| `com.shaggspeare.anylink.pro.monthly` | Auto-renewable, 1 month, $2.99 | Pro Monthly | Every Pro feature, billed monthly |
| `com.shaggspeare.anylink.pro.yearly` | Auto-renewable, 1 year, $19.99 | Pro Yearly | Every Pro feature, billed yearly |

- **Prices:** exactly $2.99 and $19.99 in every country that pays in dollars, and Apple's equivalent in the others, for
  example €2.99 and €22.99.
- **Countries:** all 175, although the app itself isn't offered in China mainland.
- **Names and descriptions:** in all 14 languages. Apple allows 35 and 55 characters.
- **Review screenshot:** the paywall (S19), the same picture for both. Take it again if the paywall or a price changes.

## Before you submit

- **Support URL** (required) has to reach a way to contact you. The site has no support page yet; the privacy policy
  ends with the contact email, so `https://www.anylink.space/privacy-policy` works until there is one.
- **Privacy Policy URL:** `https://www.anylink.space/privacy-policy`.
- **Category:** Productivity, with Lifestyle as the secondary (set).
- **iPad:** 1.0 is iPhone only (`TARGETED_DEVICE_FAMILY: "1"` in `ios/project.yml`). iPads can still run it as an iPhone
  app. To add iPad, set it back to `"1,2"` and upload iPad screenshots.
- **Age rating:** set to 17+. Unrestricted web access and user-generated content are answered yes.
- **App preview:** `design/app-store/anylink-promo-9x16.mp4` is 1080 × 1920, 20 s, H.264 at 30 fps. That size only
  fits the 5.5" iPhone slot; current iPhones take 886 × 1920, so it needs re-cutting. Apple also wants previews to be
  screen captures of the app, and this one is a designed animation, so it may be refused. Screenshots alone are fine.
