# Sign-in setup: Google, Apple and email

The code for all three sign-in methods is done on web and iOS. This guide covers the setup in the Supabase, Google, Apple, Resend and Vercel dashboards, plus what Pro needs: App Attest, iCloud, App Store Connect and their environment variables. Work through it top to bottom; each step depends on the ones above it.

## The values you'll paste

| What | Value |
|---|---|
| Website | `https://www.anylink.space` (`anylink.space` redirects here) |
| App after sign-in, and the guest demo | `https://www.anylink.space/app` |
| Web sign-in callback | `https://www.anylink.space/auth/callback` (allow-listed as `https://www.anylink.space/**`) |
| iOS sign-in callback | `anylink://auth-callback` |
| Supabase project | `xcljmzxsbepvcskjfadg` |
| Supabase OAuth callback (used by Google and Apple) | `https://xcljmzxsbepvcskjfadg.supabase.co/auth/v1/callback` |
| Apple Team ID | `376HNWM383` |
| iOS bundle ID | `com.shaggspeare.anylink` |
| Apple Services ID (web) | `com.shaggspeare.anylink.web` |
| iCloud container | `iCloud.com.shaggspeare.anylink` |
| Pro products | `com.shaggspeare.anylink.pro.monthly`, `com.shaggspeare.anylink.pro.yearly`, `com.shaggspeare.anylink.pro.lifetime` |
| App Store Server Notifications URL | `https://www.anylink.space/api/billing/apple/notifications` |
| Chrome extension, loaded unpacked | `naiejkkikjnpbfhdppghkehemjlmocjk` |

---

## 1. Database migration

Do this before the new code is deployed.

1. In the Supabase dashboard, open **SQL Editor → New query**.
2. Paste the contents of `supabase/migrations/20261008000000_accounts.sql` and click **Run**. The migration:
   - adds a `plan` column to `users`
   - removes the unique check on `users.email`
   - moves the old single-user library to `example_user@anylink.local`
   - adds a trigger that gives every new sign-up a row in `public.users`
3. To check it worked, open **Table Editor → users**. You should see the `plan` column, and the old account's email should now be `example_user@anylink.local`.

---

## 2. Supabase URL configuration

Open **Authentication → URL Configuration**.

1. Set **Site URL** to `https://www.anylink.space`.
2. Under **Redirect URLs**, add each of these:
   - `https://www.anylink.space/**`
   - `https://anylink.space/**`
   - `http://localhost:3000/**`
   - `anylink://**` (the iOS app: account confirmation and password-reset links)
   - `https://*.vercel.app/**` (so sign-in also works on Vercel preview deployments)
   - `https://naiejkkikjnpbfhdppghkehemjlmocjk.chromiumapp.org/**` (the Chrome extension loaded unpacked)
   - `https://<store id>.chromiumapp.org/**` (the Chrome Web Store build), once the store has given the extension its
     id: upload `build/anylink-extension.zip` (`npm run zip:extension`) without publishing, and the id shows in the
     Developer Dashboard. `extension/README.md` explains how to give both builds the same id.

Use the `/**` wildcards, not exact callback URLs. The app returns to `/auth/callback?next=…`, and that `?next=…` part fails an exact match. When an address isn't on the list, Supabase sends you to the Site URL instead. The app recovers from that, but you land on the home page instead of `/app`.

---

## 3. Email and password

People create an account with their email and a password, and sign in with them. No email is sent when they sign in. Email goes out only twice: a link to confirm a new account, and a link to reset a forgotten password. Each link only works in the browser, or on the iPhone, that asked for it.

### 3a. Turn on the provider

Open **Authentication → Sign In / Providers → Email** and set:

- **Enable Email provider:** on
- **Confirm email:** on. New accounts must click the link before their first sign-in; this stops anyone signing up with someone else's address. If you turn it off, accounts work immediately and the apps handle that too.
- **Minimum password length:** `8` (the apps ask for at least 8)
- **Secure email change:** on

### 3b. Email templates

Open **Authentication → Emails → Templates**.

**Confirm signup**
- Subject: `Confirm your AnyLink account`
- Body:
  ```html
  <h2>Welcome to AnyLink</h2>
  <p>Tap to confirm your email, then sign in with your password:</p>
  <p><a href="{{ .ConfirmationURL }}">Confirm my email</a></p>
  ```

**Reset Password**
- Subject: `Reset your AnyLink password`
- Body:
  ```html
  <h2>Reset your AnyLink password</h2>
  <p>Open this on the device where you asked for it:</p>
  <p><a href="{{ .ConfirmationURL }}">Choose a new password</a></p>
  <p>If you didn't ask for this, ignore this email.</p>
  ```

**Magic Link** is no longer used, so you don't need to edit it.

### 3c. Sending from your own domain (required)

Supabase's built-in sender only allows a few emails per hour, and only to your team's addresses. Real users need your own sender.

1. Create a Resend account at resend.com.
2. Go to **Domains → Add domain** and enter `anylink.space`.
3. Add the DNS records Resend shows you (SPF and DKIM) at your DNS provider. Wait until the domain shows **Verified**.
4. Go to **API Keys → Create** and copy the key.
5. In Supabase, open **Project Settings → Authentication → SMTP Settings** and turn on **Enable custom SMTP**:
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: your Resend API key
   - Sender email: `login@anylink.space`
   - Sender name: `AnyLink`
6. Open **Authentication → Rate Limits** and raise the emails-per-hour limit to around `100`.

**Test:** at `https://www.anylink.space/login`, click **New here? Create an account**.
1. Enter your email and a password. The confirmation email should arrive.
2. Click its link. You land in `/app`, signed in.
3. Sign out, then sign in again with the password.
4. Click **Forgot password?** and send a reset link. Open it in the same browser, set a new password, and sign in with it.

---

## 4. Google

### 4a. Google Cloud Console

Go to console.cloud.google.com and create a project called `AnyLink`, or pick an existing one. Then open **Google Auth Platform**. In older consoles this is **APIs & Services → OAuth consent screen**.

**Branding**

- App name: `AnyLink`
- Support email: your address
- Logo: optional
- Application home page: `https://www.anylink.space`
- Authorized domains: `anylink.space` and `supabase.co`

**Audience**

- User type: **External**.
- While the app's status is "Testing", only test users you add can sign in. Click **Publish app** when you're ready for real users.
- The basic email and profile access used here doesn't need Google's review. Google may ask you to verify `anylink.space` in Search Console, which takes one DNS TXT record.

**Data access**

Keep the default scopes: `openid`, `userinfo.email` and `userinfo.profile`.

**Clients → Create client**

- Application type: **Web application**
- Name: `AnyLink`
- Authorized JavaScript origins:
  - `https://www.anylink.space`
  - `https://anylink.space`
  - `http://localhost:3000`
- Authorized redirect URIs:
  - `https://xcljmzxsbepvcskjfadg.supabase.co/auth/v1/callback`

Click **Create**, then copy the **Client ID** and **Client secret**.

### 4b. Supabase

1. Open **Authentication → Sign In / Providers → Google**.
2. Turn it on, paste the Client ID and Client secret, and click **Save**.

The iOS app uses this same web client: it opens Google in a browser sheet, so you don't need a separate iOS client.

**Test:** at `/login`, click **Continue with Google**. You should end up at `https://www.anylink.space/app`, signed in.

---

## 5. Apple

This needs a paid Apple Developer account. Everything below is under **developer.apple.com → Certificates, IDs & Profiles**.

### 5a. App ID (the iOS app)

1. Open **Identifiers** and select `com.shaggspeare.anylink`. If it doesn't exist, create it under **App IDs → App**.
2. Turn on **Sign In with Apple** (Enable as a primary App ID).
3. Turn on **Associated Domains**. This lets `https://www.anylink.space/links/…` links open in the app.
4. Turn on **App Attest**. An install without an account signs its calls to the server with it (crawl, import link
   checks and grouping).
5. Turn on **iCloud** with CloudKit, click **Configure**, and tick the container `iCloud.com.shaggspeare.anylink`
   (create it under **Identifiers → iCloud Containers** if it isn't there). Free libraries sync through it. Turn on
   **Push Notifications** as well: CloudKit uses silent pushes to bring in changes from other devices.
6. Click **Save**. If Xcode asks, let it regenerate the provisioning profiles.

Automatic signing usually turns on items 4 and 5 by itself the first time Xcode builds to a device; check that they're
on afterwards. App Attest doesn't run in the simulator, so test it on a real iPhone. Debug builds use App Attest's
development environment and CloudKit's development database; TestFlight and App Store builds use production for both.

### 5b. Services ID (the website)

1. In **Identifiers**, click **+**, choose **Services IDs**, and click **Continue**.
2. Set the description to `AnyLink Web` and the identifier to `com.shaggspeare.anylink.web`, then click **Register**.
3. Open the new Services ID, turn on **Sign In with Apple**, and click **Configure**:
   - Primary App ID: `com.shaggspeare.anylink`
   - Domains and Subdomains: `xcljmzxsbepvcskjfadg.supabase.co`
   - Return URLs: `https://xcljmzxsbepvcskjfadg.supabase.co/auth/v1/callback`
4. Click **Next**, then **Done**, **Continue** and **Save**.

### 5c. Signing key

1. Open **Keys** and click **+**.
2. Name it `AnyLink Sign in with Apple`.
3. Turn on **Sign in with Apple**, click **Configure**, and pick `com.shaggspeare.anylink` as the primary App ID.
4. Click **Register**, then **Download** the `.p8` file. You can only download it once, so store it somewhere safe.
5. Note the **Key ID**.

### 5d. Client secret

Supabase needs a secret generated from the `.p8` file, not the file itself.

1. Open supabase.com/docs/guides/auth/social-login/auth-apple and find the secret generator on that page.
2. Enter:
   - Team ID: `376HNWM383`
   - Key ID: from step 5c
   - Services ID: `com.shaggspeare.anylink.web`
   - The contents of the `.p8` file
3. Copy the generated secret.

**The secret expires after 6 months.** Set a calendar reminder to make a new one. If it expires, Apple sign-in on the website stops working; the iOS button keeps working.

### 5e. Supabase

1. Open **Authentication → Sign In / Providers → Apple** and turn it on.
2. Set **Client IDs** to `com.shaggspeare.anylink.web,com.shaggspeare.anylink`. You need both: the iOS ID is what lets the iPhone's built-in button work.
3. Paste the secret from step 5d into **Secret Key (for OAuth)** and click **Save**.

### 5f. Emails to "Hide My Email" users (optional)

Apple users who hide their email get an `@privaterelay.appleid.com` address. Supabase's sign-in emails don't need this step. If you'll ever email users yourself:

1. Open **Services → Sign in with Apple for Email Communication**.
2. Register `anylink.space` and `login@anylink.space`.

### 5g. App Store Connect (Pro)

Pro is sold only in the iOS app. Everything here is in App Store Connect.

1. **Agreements, Tax, and Banking:** accept the Paid Apps agreement, and fill in the tax forms and the bank account.
   Nothing can be sold until it's active.
2. Join the **App Store Small Business Program** at developer.apple.com/app-store/small-business-program.
3. **Apps → + → New App:** iOS, the name from `docs/app-store-listing.md`, the bundle ID `com.shaggspeare.anylink`,
   and any SKU, such as `anylink-ios`.
4. **Monetization → Subscriptions:** create the group **AnyLink Pro**, and add to it, at the same level:
   - `com.shaggspeare.anylink.pro.monthly`: 1 month, $2.99
   - `com.shaggspeare.anylink.pro.yearly`: 1 year, $19.99
5. **Monetization → In-App Purchases:** add a **Non-Consumable**, `com.shaggspeare.anylink.pro.lifetime`, at $49.99.
6. Give each product the display name, description and review screenshot from `docs/app-store-listing.md`
   § In-app purchases. The ids must match `src/lib/billing/apple.ts` and `ios/AnyLink/AnyLink.storekit` exactly.
7. **App Information → App Store Server Notifications:** set both the **Production Server URL** and the **Sandbox
   Server URL** to `https://www.anylink.space/api/billing/apple/notifications`, with Version 2 notifications.
8. **Users and Access → Sandbox:** add a sandbox tester, with an email address that isn't anyone's Apple Account.
9. Copy the app's **Apple ID**, a number, from **App Information**. It goes into `APPLE_APP_ID` in step 7.

**Test:** follow the purchase section of `docs/pro-qa.md` on a real iPhone with the sandbox tester.

---

## 6. JWT signing keys

This makes sign-in checks on the server faster.

1. Open **Project Settings → JWT Keys**.
2. If it says **Legacy JWT secret**, click **Migrate**. This creates an ECC (P-256) key.
3. Click **Rotate** to make the new key current.

The server then verifies each request itself instead of calling Supabase every time. People who are already signed in stay signed in.

---

## 7. Vercel

1. In **Settings → Domains**, make sure `www.anylink.space` is the production domain and `anylink.space` redirects to it. That way sign-in never lands on the `.vercel.app` address.
2. In **Settings → Environment Variables**:
   - Delete `CURRENT_USER_ID` and `API_TOKEN`.
   - Keep `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL`.
   - Add `APP_ATTEST_SECRET` and `APPLE_APP_ID` to **Production**, as described in the table below.
3. Redeploy.
4. Check that `https://www.anylink.space/.well-known/apple-app-site-association` returns JSON containing `376HNWM383.com.shaggspeare.anylink`.
5. Check that `https://www.anylink.space/api/attest/challenge` returns `{ "challenge": … }`, not a 503.

In your local `.env.local`, also delete `CURRENT_USER_ID` and `API_TOKEN`.

### The variables Pro added

| Variable | Where it's set | What it does |
| --- | --- | --- |
| `APP_ATTEST_SECRET` | Vercel → Production, and `.env.local` if you test locally | Signs the App Attest registration challenges, so they need no table. Use any long random string, such as the output of `openssl rand -base64 48`. Until it's set, `/api/attest/*` answer 503: iOS installs without an account fall back to the per-IP crawl limit, and their import link checks and grouping fail. |
| `APP_ATTEST_DEV_SECRET` | Only `.env.local`, or a server you point the simulator at. **Never Production.** | The simulator can't attest, so Debug builds there send this value in an `X-AnyLink-Dev` header instead. It must be 32 characters or more, and the same as `APP_ATTEST_DEV_SECRET` in `ios/Config.xcconfig` (step 8). Vercel's production deployment ignores the header whatever the variable says. |
| `APPLE_SIGN_IN_KEY`, `APPLE_SIGN_IN_KEY_ID` | Vercel → Production | The contents of the Sign in with Apple `.p8` file and its Key ID (step 5c). When someone signs in with Apple on iPhone, the server uses them to get Apple's refresh token, and deleting the account ends the grant with it. Without them the account is still deleted, but the grant stays, and the server logs "Apple token not kept" at sign-in. Take the key listed under **Certificates, IDs & Profiles → Keys**: App Store Connect's API keys are also called `AuthKey_….p8`, and don't work here. No test request can prove the key, because Apple gives a made-up code the same answer whatever signed it. Sign in with Apple on a real iPhone, then check that `users.apple_refresh_token` is filled in for that account. |
| `APPLE_APP_ID` | Vercel → Production | The app's numeric Apple ID (step 5g, item 9). Purchases and notifications from the Production App Store are verified against it, and refused while it's missing. Sandbox purchases, which TestFlight and App Review use, work without it. |
| `APP_STORE_ALLOW_XCODE` | Only `.env.local`, as `1`, while you test purchases from Xcode's StoreKit configuration against `npm run dev`. **Never on Vercel.** | Accepts transactions signed by Xcode instead of Apple. Nothing can check those, so anyone could forge one, and a production build (`next start`, every Vercel deployment) ignores the variable. |

---

## 8. iOS config

`ios/Config.xcconfig` isn't committed. It should contain:

```
ANYLINK_API_BASE = https:/$()/www.anylink.space
SUPABASE_URL = https:/$()/xcljmzxsbepvcskjfadg.supabase.co
SUPABASE_ANON_KEY = <the same anon key as NEXT_PUBLIC_SUPABASE_ANON_KEY>
DEVELOPMENT_TEAM = 376HNWM383
APP_ATTEST_DEV_SECRET =
```

Keep the `$()`. Xcode config files treat `//` as the start of a comment, so without it the URL gets cut off.

`APP_ATTEST_DEV_SECRET` is only for Debug builds on the simulator, against a server with the same value (step 7). Leave
it empty otherwise. Release builds blank it, and production ignores it.

After changing it, run `xcodegen generate` in `ios/`.

---

## 9. Testing

| Where | What to check |
|---|---|
| `/login` on the website | Each method signs you in: email and password, Google and Apple. Create account sends a confirmation link, and Forgot password lets you set a new password. |
| The website, signed out | `/app` shows the demo library. After 2 saves, a sign-up prompt appears. Sign up, and your 2 saves are in your new library. |
| iPhone (Apple needs a real device) | The Apple button, Google, and email and password all sign you in. A reset link opened on the phone asks for a new password. |
| iPhone, "Skip for now" | After 2 saves, a sign-up sheet appears. Sign up, and your saves upload. |
| iPhone, universal links | Tapping `https://www.anylink.space/links/<id>` in Notes opens the app. |
| Supabase | Each test account appears under **Authentication → Users**, with a matching row in **Table Editor → users**. |
| Pro, App Attest, iCloud and the extension | The TestFlight script in `docs/pro-qa.md`. |

## Common errors

| Error | Cause |
|---|---|
| `redirect_uri_mismatch` (Google) | The redirect URI in step 4a doesn't exactly match `https://xcljmzxsbepvcskjfadg.supabase.co/auth/v1/callback`. |
| `invalid_client` (Apple, website) | The Services ID, domain or return URL in step 5b is wrong, or the secret has expired. |
| `Unacceptable audience` (Apple, iPhone) | `com.shaggspeare.anylink` is missing from **Client IDs** in step 5e. |
| You land on `/login?error=1`, or on the home page with `?code=…` in the address | The site's `/**` entry is missing from **Redirect URLs** in step 2. |
| No email arrives | Custom SMTP isn't set up (step 3c), or you've hit the rate limit. |
| iOS build: "Associated Domains capability" signing error | Step 5a, item 3 hasn't been done yet. |
| iOS build: an App Attest, iCloud or Push Notifications signing error | Step 5a, items 4 and 5 haven't been done yet. |
| `/api/attest/challenge` answers 503 | `APP_ATTEST_SECRET` isn't set in Vercel, or the deploy after setting it hasn't happened (step 7). |
| A purchase leaves the account free, and `POST /api/v1/billing/apple` answered 403 `environment` | A Production purchase while `APPLE_APP_ID` is missing, or an Xcode StoreKit purchase anywhere but `npm run dev` with `APP_STORE_ALLOW_XCODE=1` (step 7). |
| Renewals and expiries don't reach the account | The notification URL in step 5g, item 7, is missing or not set to Version 2. |

## Rollout order

1. Run the migration (step 1).
2. Deploy the website.
3. Ship the iOS build.

Older iOS builds send the old shared `API_TOKEN`, which the API no longer accepts. They'll ask to sign in again.
