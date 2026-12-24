-- Apple's refresh token from Sign in with Apple in the iOS app. Deleting the account ends that grant with it (App Store
-- 5.1.1(v)), so nobody has to sign in to Apple again to delete. Null: they signed in another way, or before this.
--
-- Safe to rerun. Apply before deploying the code that uses it.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS apple_refresh_token text;
