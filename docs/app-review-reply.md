# Reply to App Review: Guideline 2.1, Information Needed (1.0)

**Sent on 2026-12-25**, with the video, as the reply and in the review notes. Version 1.0 (build 18) went in right after,
together with the AnyLink Pro group, Pro Monthly and Pro Yearly. If Apple asks again, start from here.

Paste the text below in two places in App Store Connect: the reply to App Review, and App Review Information → Notes,
where it replaces the current notes. The demo account's email and password stay in the sign-in fields there.

Attach the video in both places: App Review Information has an Attachment field for one file (.mp4 works), and the reply
has Attach File. This repository is public, so the video never goes in here. Notes holds 4,000 bytes, and the text has
3,987.

## The text

```
Hello, and thank you for the review. Here is the information you asked for. We also attached a newer build with our in-app subscription, AnyLink Pro (see 7).

1. SCREEN RECORDING
Attached: two recordings from a physical iPhone, joined, private details covered.
0:00 Launch, AnyLink Pro and its prices, registration, Pro turned on (already subscribed in TestFlight).
0:41 Registration, saving, reading, collections, search, account deletion.
Signing in uses the same screen.

2. PURPOSE AND AUDIENCE
AnyLink is a personal bookmark manager for people who save articles, recipes, videos and products and can't find them again, because the links end up scattered across browser tabs, chats and notes. It keeps them in one library, gives each a title, image and reading time, and lets people organise, search and read them.

3. HOW TO USE THE APP
The main features need no account and no purchase. The library then stays on the iPhone.
- Save: tap + and paste a web address, or tap Share in Safari and choose AnyLink.
- Read: tap a saved link.
- Organise: open Collections, create one, and move links into it.
- Find: use Search.
- Optional: widgets, Shortcuts actions, and a keyboard for copying saved images (needs Full Access).
With AnyLink Pro, the library is in the user's account, the same on the iPhone and at https://www.anylink.space.
Demo account (it has Pro): the email and password are in the sign-in fields of App Review Information. Open Profile, tap the card at the top, then Continue with email.
New accounts: Sign in with Apple, Google or email.
Account deletion: Profile > Delete account. It deletes the account and its library, images included. Please use a new account for this, so the demo account keeps working.
No sample files are needed. Any public web address works.

4. EXTERNAL SERVICES
- Supabase: database, image storage and authentication
- Vercel: website and API hosting
- Anthropic (Claude API): summaries, tags and image captions in a Pro library, and collections for imported links. Only after the user allows it: the app asks first, naming Anthropic and what is sent. Profile > AI changes it.
- Microlink: a page's title and image when our server can't read the page
- Resend: account emails
- Apple and Google: sign-in. Apple App Attest: abuse prevention
- YouTube and Vimeo: embedded players for saved videos
- X: public post data, for saved links to posts
Payments go through Apple's In-App Purchase only. There are no ads, analytics or tracking.

5. REGIONAL DIFFERENCES
None. The features are the same in every region. The app is not offered in China mainland. The interface is in 14 languages, and prices are in the App Store's currency for the region.

6. REGULATED INDUSTRY AND THIRD-PARTY MATERIAL
AnyLink is not in a regulated industry and has no built-in catalogue of third-party content. Users choose which public web pages to save. The app shows a page's title, image and readable text in that user's library, with a link to the original. Videos play in YouTube's and Vimeo's own players.
User content: libraries are private. With Pro, a user can turn on a share link for a collection. Only people who have the link can view it, and the owner can turn it off at any time. There is no public feed, user search, profile page, comment or message, so there are no reporting or blocking controls.

7. IN-APP PURCHASES
AnyLink Pro, an auto-renewable subscription: Pro Monthly ($2.99) or Pro Yearly ($19.99). Both include the same: one library on the iPhone and the web, AI summaries and tags, layouts for articles, videos, recipes and products, a second read of pages that won't load, price history and alerts, link checks, share links and export.
Open Profile > AnyLink Pro to buy or restore it. Buying needs an account, because Pro keeps the library in it and opens it on the web. The app asks before the purchase.
To test buying, sign out of the demo account and make a new one.
When Pro ends, nothing is deleted. The library stays on the iPhone.
```

## The recording

Only for a new take, if Apple asks for one.

Record build 17 or later, the build that's attached to the submission, on your iPhone with the latest iOS. Turn on Do Not
Disturb, and use a library you don't mind Apple seeing. Start from the Home Screen with AnyLink deleted and reinstalled,
so the first launch shows.

**Buy with a sandbox tester.** App Store Connect has two; take the US one, so prices show in dollars, as in the reply.
Reinstall AnyLink first. Then, on the iPhone, sign out in Settings → your name → Media & Purchases, and sign in to the
tester in Settings → Developer → Sandbox Apple Account. Its yearly plan lasts an hour, enough for one take. Before another
take, clear its purchases: App Store Connect → Users and Access → Sandbox, select the tester, then **Clear Purchase
History**. Buying is free in TestFlight either way. But with your own Apple Account the purchase renews for up to a week,
and it belongs to the AnyLink account from that take, so the next take couldn't buy Pro.

**Delete a throwaway account, never the demo account.** App Review needs the demo account to keep working. The
throwaway needs a real mailbox, in case sign-up sends a confirmation. If no email comes, the account already works.

1. Start Screen Recording from Control Center, then open AnyLink. Go through the first-launch screens without an account.
2. Tap +, paste an article's address, and save it.
3. In Safari, open a recipe page, tap Share → AnyLink, and go back to the app. One that shows everything:
   https://www.kingarthurbaking.com/recipes/banana-bread-recipe
4. Open the article and scroll through the reader.
5. In Collections, make a collection and move the article into it. Then find the article in Search.
6. In Profile, tap the card at the top, then Continue with email → New here? Create an account, and create the throwaway
   account. The app says "Signed in. Without Pro, your library stays on this iPhone."
7. In Profile, tap AnyLink Pro. Scroll through the page slowly, keep Yearly selected, tap Continue, and confirm in
   Apple's sheet. The app says "You're on Pro" and moves the library to the account.
8. When the app asks about AI, pause on the question so it can be read, then tap Allow.
9. Open the recipe, and show its times, ingredients and steps. Save one more link, and show its AI summary and tags.
10. Open the collection, turn on "Anyone with the link can view", and open that link in Safari. Then turn it off.
11. In Profile, sign out and sign in again.
12. In Profile, tap Delete account… and confirm. On the sign-in page that opens, tap Not now, and show that the library is
    empty. Stop the recording.
