# Reply to App Review: Guideline 2.1, Information Needed (1.0)

Paste the text below in two places in App Store Connect: the reply to App Review, and App Review Information → Notes,
where it replaces the current notes. The demo account's email and password stay in the sign-in fields there.

Replace `<VIDEO LINK>` first. In the reply you can attach the video instead; Notes needs a link that opens without a login.

## The text

```
Hello, and thank you for the review. Here is the information you asked for.

1. SCREEN RECORDING
<VIDEO LINK>
Recorded on a physical iPhone. It starts with launching the app and shows saving links, reading, collections, search, account registration, sign-in, sharing a collection and account deletion. The app has no paid content.

2. PURPOSE AND AUDIENCE
AnyLink is a personal bookmark manager for people who save articles, recipes, videos and products and then can't find them again. Saved links usually end up scattered across browser tabs, chats and notes. AnyLink keeps them in one library, gives each link a title, image and reading time, and lets people organise, search and read what they saved.

3. HOW TO USE THE APP
No account is needed for the main features:
- Save: tap + (New link) and paste a web address, or tap Share in Safari and choose AnyLink.
- Read: tap a saved link.
- Organise: open Collections and create one, then move links into it.
- Find: use Search.
- Optional: AnyLink also has widgets, Shortcuts actions, and a keyboard for copying saved images, which needs Full Access.
Signing in is optional and free. Open Profile and tap the card at the top. Use Sign in with Apple, Google or email. A demo account is in the sign-in fields of App Review Information. An account syncs the library with https://www.anylink.space and adds AI summaries and tags, price alerts, share links and export.
Account deletion: Profile > Delete account, when signed in. It deletes the account and its library and images.
No sample files are needed. Any public web address works.

4. EXTERNAL SERVICES
- Supabase: database, image storage and authentication
- Vercel: hosting for our website and API
- Anthropic (Claude API), only after the user allows it: the app asks first, naming Anthropic and what is sent. It writes summaries and tags for saved pages and captions for saved images in an account, and suggests collections for imported links. Change it in Profile > AI.
- Microlink: fetches a page's title and image when our server can't read the page
- Resend: account emails
- Apple and Google: sign-in. Apple App Attest: abuse prevention.
- YouTube and Vimeo: embedded players for saved videos
- X: public post data, when a user saves a link to a post
There are no payment processors, ads, analytics or tracking.

5. REGIONAL DIFFERENCES
None. The app's features are the same in every region where it is available. It is not offered in China mainland. The interface is available in 14 languages: English and 13 translations. Saved pages appear in their own language, and product prices in the store's currency.

6. REGULATED INDUSTRY AND THIRD-PARTY MATERIAL
AnyLink is not in a regulated industry. It has no built-in catalogue of third-party content. Users choose which public web pages to save. AnyLink shows a page's title, image and readable text in that user's library, with a link to the original. Videos play in YouTube's and Vimeo's own embedded players.

User content: libraries are private. A signed-in user can turn on a share link for a collection. Only people who have that link can view it, and the owner can turn it off at any time. There is no public feed, user search, profile page, comment or message in the app, so it has no reporting or blocking controls.

7. IN-APP PURCHASES
None. Version 1.0 is free, with no purchases or subscriptions.
```

## The recording

Record build 13 or later. Use your iPhone on the latest iOS, with the build that's attached to the submission. Turn on
Do Not Disturb, and use a library you don't mind Apple seeing. Start from the Home Screen with AnyLink deleted and
reinstalled, so the first launch shows.

**Delete a throwaway account, never the demo account.** App Review needs the demo account to keep working. The
throwaway needs a real mailbox, in case sign-up sends a confirmation. If no email comes, the account already works.

1. Start Screen Recording from Control Center, then open AnyLink. Go through the first-launch screens without an account.
2. Tap +, paste an article's address, and save it.
3. In Safari, open a recipe or product page, tap Share → AnyLink, and go back to the app. One that shows everything:
   https://www.kingarthurbaking.com/recipes/banana-bread-recipe
4. Open the article and scroll through the reader.
5. In Collections, make a collection and move a link into it. Then find that link in Search.
6. In Profile, tap the card at the top and create the throwaway account by email. Confirm it if an email comes. When the
   app asks about AI, pause on the question so it can be read, then tap Allow. Show the library synced.
7. Save one more link, and show its AI summary and tags.
8. Open the collection, turn on its share link, and open that link in Safari. Then turn sharing off.
9. In Profile, sign out and sign in again.
10. In Profile, tap Delete account…, confirm, and show the sign-in page that opens. Stop the recording.
