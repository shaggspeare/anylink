-- Whether the account lets AnyLink send its saves to Anthropic (App Store 5.1.2(i)).
-- Null: not asked yet, which counts as no. The server checks it before every model call (src/lib/db/current-user.ts).
--
-- Safe to rerun. Apply before deploying the code that reads it.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS ai_consent boolean;
