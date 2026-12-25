# Pro QA script (TestFlight)

Run this on the TestFlight build before submitting. With the setup done, it takes about an hour. It gathers the
"Check by hand" steps from `docs/pro-progress.md` and the phase gates in `docs/pro-build-plan.md`, without repeats.
Tick each box when it passes. When something fails, write down the device, the account and the time, so the Vercel
logs can be matched.

Without Pro, people save on the iPhone only (`docs/adr/0003-without-pro-saves-stay-on-the-iphone.md`). iCloud sync is
parked, so one iPhone, **A**, is enough. When it comes back, add its checks from this file at `fb4b4ae`.

## Before you start (about 15 minutes, the day before is fine)

- [ ] Production runs the latest server code, every migration is applied, and Vercel has `APP_ATTEST_SECRET` and
      `APPLE_APP_ID` (`docs/auth-setup.md` step 7).
- [ ] **A** has the TestFlight build. Delete any older AnyLink from it first.
- [ ] Purchases on **A** go to your sandbox tester, so a month lasts 5 minutes. TestFlight's own purchases renew only
      once a day. On A: Settings → your name → Media & Purchases → Sign Out, then Settings → Developer → Sandbox
      Apple Account → sign in.
- [ ] Two accounts made on the web with email and password, each confirmed: **QA-F** stays free, and **QA-M** buys
      monthly and then yearly. Plus-addresses such as `you+qa-m@…` work.
- [ ] Five test links in a note on A: an article with an author (from the Guardian or BBC News, say), a YouTube video,
      a Vimeo video, a recipe page with a recipe card (BBC Good Food or Serious Eats), and a product page from a big
      shop.
- [ ] A bookmarks file of about 50 links in Files on A. Export one from Chrome, or from anylink.space → Settings →
      Bookmarks (HTML) with an account that has Pro.
- [ ] A computer with Chrome, and the Supabase SQL Editor open on production for these read-only checks:

```sql
-- An account's plan
select email, plan, plan_product, plan_expires_at, plan_transaction, plan_revoked from users where email = '<email>';

-- The newest App Attest keys
select environment, sign_count, crawl_count, check_count, group_count, created_at
from app_attest_keys order by created_at desc limit 3;

-- An account's links, then any URL saved twice
select count(*) from links where user_id = (select id from users where email = '<email>') and deleted_at is null;
select url, count(*) from links where user_id = (select id from users where email = '<email>')
group by url having count(*) > 1;
```

## 1. Free, on the iPhone (10 min)

- [ ] On A, open AnyLink. The library opens, with no sign-in wall.
- [ ] Add the article with **+**. It gets a title, an image and a reading time, without a summary or AI tags.
- [ ] Close the app. Share the recipe to AnyLink from Safari, then run the **Save to AnyLink** shortcut with the
      YouTube link. Open the app: both are there, and they fill in with titles and images.
- [ ] The key query shows a `production` key, with `crawl_count` at 3 or more. Relaunching doesn't add a key.
      `select count(*) from links where url like '%<part of the article URL>%'` is 0: the server kept nothing.
- [ ] Add the product and the Vimeo link with **+**. Open each of the five: each has the generic layout, ending with
      its upsell line, such as "Pro adds the summary, the author and the date here." Tapping the line opens the
      paywall.
- [ ] Add a note to the article, highlight a sentence in it, and share a photo to AnyLink from Photos.
- [ ] Collections → Import links → the bookmarks file. The links group into collections, and the dead ones are
      listed. `check_count` and `group_count` have gone up.
- [ ] Add the AnyLink widget to the Home Screen. It shows the latest saves.
- [ ] Profile says "Stored on this iPhone", and that AnyLink Pro would keep the library in your account.
- [ ] Sign in as QA-F, then sign out again. The toast says "Signed in. Without Pro, your library stays on this iPhone.",
      nothing in the library changes, and QA-F has no links on the server.

## 2. What free can't do (5 min)

- [ ] On A, turning on sharing for a collection opens the paywall. So does tapping "Pro tracks this price for you and charts
      its history." under the product, which has no price alert to set.
- [ ] Signed in as QA-F, Profile → Export library opens the paywall too, and its footer reads "Export is a Pro feature."
      Sign out again.
- [ ] Profile shows AnyLink Pro as "Free", and Sync with web as "Pro". Both open the paywall.
- [ ] On the web as QA-F, the library reads "Your library is on your iPhone". There's no New collection or Import links.
      **Add**, N, pasting a link and **Save** on someone's shared collection each open the Pro dialog, which says "Pro is
      sold in the AnyLink iOS app." The Export buttons do too. Settings shows "Plan: Free" and **See what Pro adds**.
- [ ] On the web signed out, save two notes. The third opens the Pro dialog, with **Have Pro? Sign in**. Leave the two
      there for section 3.

## 3. Buy monthly, and upgrade (10 min)

- [ ] On A: Profile → AnyLink Pro. The paywall lists the benefits, both plans with their prices (Yearly selected),
      Restore purchases, and the Terms of Use and Privacy Policy links.
- [ ] Choose Monthly → Continue. "Sign in to buy Pro" appears: sign in as QA-M, then buy with the sandbox tester. The
      toast "You're on Pro" shows, and Profile shows Pro.
- [ ] The plan query for QA-M shows `pro`, `sandbox:com.shaggspeare.anylink.pro.monthly` (sandbox purchases are
      labelled), an expiry about 5 minutes away, and a `plan_transaction`.
- [ ] A progress screen uploads the local library. Swipe the app away halfway through and reopen it. The
      upload picks up again and finishes.
- [ ] On the web, choose **Have Pro? Sign in** in the browser with the two notes from section 2, as QA-M. Every link,
      collection, note, highlight and the photo from A is there, and so are the two notes. The duplicates query returns no
      rows.
- [ ] Save a link and make a collection on the web. Both reach A. Save one on A. It reaches the web.

## 4. Pro templates (5 min)

Check each on A and on the web, both as QA-M.

- [ ] The article shows "By {author} · {date}" and a summary card.
- [ ] The YouTube and Vimeo videos play in place. On A, nothing loads from the video site before you tap play.
- [ ] The recipe shows its time chips, an ingredient checklist and numbered steps.
- [ ] The product shows its price and chart. Set an alert above the current price: "Under your price" shows.
- [ ] A new save gets an AI summary and tags.
- [ ] Five minutes after the purchase, QA-M's expiry has moved forward: the renewal reached the server.

## 5. Share links and export (7 min)

- [ ] On A, turn on sharing for a collection and copy its link. In a private browser window, the link shows the
      collection and its links. Keep it for sections 6 and 9.
- [ ] On A: Profile → Export library → "Bookmarks (HTML)", then "Everything (JSON)", then "Spreadsheet (CSV)". Each
      opens the Files save sheet with `anylink-{date}.{ext}`.
- [ ] On the web as QA-M, the three Export buttons in Settings download the same files.
- [ ] Import the HTML into Chrome (Bookmarks → Import bookmarks). The folders match the collections.
- [ ] Open the CSV in Numbers. Non-English titles read correctly, and commas and line breaks stay inside their cells.

## 6. Lapse (10 min, including a 5-minute wait)

- [ ] On A: Profile → Manage Subscription → cancel. While the period runs out, do section 7.
- [ ] Once it has ended, the plan query for QA-M shows `free`, with `plan_expires_at` at the moment Pro ended. The
      expiry notification reached the server.
- [ ] A shows a one-time notice and stays signed in. Every link, collection, note, highlight and the
      photo is still there, now in a local library.
- [ ] The share link from section 5 reads as not found. On the web as QA-M, the collection's share dialog says the
      link is paused.
- [ ] The web still has QA-M's whole library, and Settings shows "Plan: Free". Editing, moving and deleting still work.
      **Add** opens the Pro dialog, and deleting a collection asks first.
- [ ] With the web's Add form open when the period ends, Save opens the Pro dialog. Escape closes only that, and the form
      still has what you typed.
- [ ] Save a link on A (call it I). It doesn't reach the web.
- [ ] A save in the last seconds of Pro isn't lost: with the add sheet open on A when the period ends, tap Save. The notice
      shows, and the link is in the library.

## 7. Chrome extension (5 min, during the wait)

- [ ] In `chrome://extensions`, turn on Developer mode and load `extension/` unpacked. Its id is
      `naiejkkikjnpbfhdppghkehemjlmocjk`. If the Chrome Web Store build is uploaded, test that one instead.
- [ ] Sign in with Google and sign out. Then sign in with email as QA-F and save a tab: "Saving on the web needs AnyLink
      Pro." Sign out, and sign in with an account that has Pro.
- [ ] Save a tab into a collection. "Saved. Open it in AnyLink" opens it on the web, with an image and an excerpt.
- [ ] Force a token refresh. In the service worker's console, run
      `chrome.storage.local.get("session").then(({session}) => chrome.storage.local.set({session: {...session, expiresAt: 0}}))`,
      then reopen the popup. The collections load.

## 8. A build from when Pro was parked (5 min)

- [ ] Before section 1, or on another iPhone: install build 13 from TestFlight → AnyLink → Previous Builds.
- [ ] Signed in with an account without Pro, it says "Pro has ended", and every link is in a library on the iPhone.
- [ ] Update to the current build. The same library is there, and saving still works.

## 9. Resubscribe yearly (4 min)

- [ ] On A: Profile → AnyLink Pro → Yearly → Continue. Pro is back, and the plan query shows
      `sandbox:com.shaggspeare.anylink.pro.yearly`, with the same `plan_transaction` as before.
- [ ] I is uploaded once: it's on the web, and the duplicates query returns no rows. **Add** works on the web again.
- [ ] The share link from section 5 works again, at the same address.

## 10. Restore (3 min)

- [ ] Delete the app from A and install it again from TestFlight. Sign in as QA-F, then Profile → AnyLink Pro →
      Restore purchases. QA-F stays Free, and the paywall says "AnyLink Pro on this Apple Account belongs to another
      AnyLink account."
- [ ] Sign in as QA-M, delete the app without signing out, and install it again. Profile → AnyLink Pro → Restore purchases
      asks to sign in (build 16 or later). Sign in as QA-M: the library comes back.

## Afterwards

- [ ] Cancel QA-M's yearly subscription on A, so it stops renewing.
- [ ] On A, signed out, save a link. Sign in as QA-M, which has Pro until the period ends, and the link moves to its library.
      Delete the account from Profile, and tap **Not now** on the sign-in page: the library is empty (build 15 or later).
- [ ] Straight after that, while the yearly period still runs, make a new account on A, then Profile → AnyLink Pro → Restore
      purchases: "You're on Pro". The account that bought it is gone, so Pro moves to this one. In Vercel Logs, "Purchase of
      another account recorded signed …" says when Apple signed what Restore sent. Note how long before the restore that
      was: the server refuses a copy older than a day, so Restore has to send a fresh one.
- [ ] On A, sign out of the sandbox tester (Settings → Developer → Sandbox Apple Account), and sign back in under
      Media & Purchases.

## Extra checks, if there's time

From earlier phases' "Check by hand":

- [ ] Replay an account-less `POST /api/crawl` captured with Proxyman: 403 `replay`. Change the body and send it
      again: 403 `invalid` (Phase 2).
- [ ] Set a key's `crawl_count` to 200 for today. A new link on that device shows the "Too many previews…" notice.
      Reset the count afterwards (Phase 2).
- [ ] On production, a call with an `X-AnyLink-Dev` header gets 403 (Phase 2).
- [ ] Call `/api/cron/price-check` with `Authorization: Bearer $CRON_SECRET`. Only Pro accounts' products get new price
      snapshots (Phase 1).
- [ ] Export the JSON of a big library, and check the hosting size limit doesn't cut it off (Phase 7).
- [ ] In Vercel Logs, a free account's `POST /api/crawl` makes no call to api.anthropic.com (Phase 1).
- [ ] After a subscription has ended, buy Pro from a second AnyLink account with the same sandbox tester, and keep the first
      account. Pro goes to the second. Some developers report that the sandbox keeps the first account's id on such a
      purchase; the paywall would then say it belongs to another account.

---

## Launch hardening checklist

What to flip around submission. Some of it is safe only at a given moment, so each item says when.

### Before the TestFlight run

- [ ] **Only when iCloud sync comes back: deploy the CloudKit schema to Production.** TestFlight and the App Store use
      CloudKit's production database.
  1. Run a Debug build that saves a link, a note, an image and a collection, so the Development schema has every
     record type and field.
  2. In the CloudKit Console, open `iCloud.com.shaggspeare.anylink` → Schema → **Deploy Schema Changes**.
  3. Deploy again whenever the SwiftData models change. Production can add record types and fields, but never
     remove them, so deploy only what a release uses.

### Right before submitting

- [x] **Refuse development App Attest keys in production** (live since 2026-11-15). The `TODO` in step 8 of `checkAttestation`
      (`src/lib/app-attest.ts`) marks it. On `VERCEL_ENV=production`:
  - `POST /api/attest/register` refuses a key whose environment is `development`;
  - `verifyAssertion` (`src/lib/db/attest-keys.ts`) refuses stored keys whose `environment` is `development`, so keys
    registered before the change stop working too.
  - Both answer 403, never 401. Then, optionally: `delete from app_attest_keys where environment = 'development';`.
  - Afterwards, a Debug build on a real iPhone can't use production without an account. Test those against a local
    server with `APP_ATTEST_SECRET` set, or use TestFlight, whose builds attest in production.
- [x] **Vercel Production** has `APPLE_APP_ID` (without it, real App Store purchases are refused; the sandbox works
      either way) and `APP_ATTEST_SECRET`. No Vercel environment has `APP_STORE_ALLOW_XCODE`, and Production has no
      `APP_ATTEST_DEV_SECRET` (checked on 2026-12-25).
- [x] **App Store Connect** has the Production and Sandbox notification URLs, Version 2 (`docs/auth-setup.md` 5g).
- [x] **The privacy policy is deployed** before App Review reads it. It describes the local library (Phase 3) and
      upgrade and lapse (Phase 5), so ship it with them, not ahead of them.
- [x] **Delete account mentions the subscription.** Apple's guideline 5.1.1(v) asks an app with auto-renewable
      subscriptions to say that billing continues through Apple until it's cancelled. The iOS and web confirmations and
      the privacy policy all say it.
- [x] **The tour's save step** (`src/lib/tour.ts`) says which parts of a save need Pro.
- [x] **The listing:** the copy and the App Privacy answers are approved and entered, the demo account has Pro and is in
      the sign-in fields, and the questions in `docs/app-store-listing.md` § Before you submit are settled.
- [ ] **The placeholder account,** if you want: `example_user@anylink.local` was grandfathered to Pro, so the crons
      still check its links.
  - To stop that, run `update public.users set plan = 'free' where email = 'example_user@anylink.local';`.
  - Or delete it with `delete from public.users where email = 'example_user@anylink.local';`. Its library goes with
    it, because the tables cascade. Its images stay in the `hero-images` bucket.
- [ ] Submit the app, and the Chrome extension.

### When the app is live

- [ ] **Set `APP_STORE_URL`** in `src/lib/pro.ts` to `https://apps.apple.com/app/id<APPLE_APP_ID>`, and deploy. That
      shows the landing page's pricing section and its nav link in production, and points the Pro dialog and "Get the
      iPhone app" at the App Store. Don't set it before the listing is live: production mustn't advertise Pro until
      people can buy it.

### Weeks later

- [ ] **Remove `src/lib/ios-types.ts`** once no build from before Phase 6 is still installed. TestFlight builds expire
      after 90 days, and App Store users update over a few weeks. Its `ponytail:` comment marks it. It's used by
      `src/app/api/crawl/route.ts`, `src/app/api/v1/actions/[name]/route.ts`, `src/app/api/v1/library/route.ts` and
      `src/app/api/v1/shared/[token]/route.ts`. The `X-AnyLink-Types` header goes with it: the web sends it from
      `src/components/add-link-flow.tsx`, and iOS from `LiveAPI.swift` and `LiveCrawler.swift`.
- [ ] Optional: decide how long to keep `app_attest_keys`. Nothing deletes them now, and the privacy policy promises
      no limit. A monthly `delete from app_attest_keys where last_used_at < now() - interval '6 months';` would do.
