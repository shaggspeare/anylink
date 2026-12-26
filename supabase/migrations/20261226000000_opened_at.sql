-- When a link was first opened, on the web or the iPhone: "Five saves" offers the ones that haven't been.
-- Null for links opened before this was kept.
--
-- Safe to rerun. Apply before deploying the code that reads it: every library read selects this column.
ALTER TABLE public.links ADD COLUMN IF NOT EXISTS opened_at timestamptz;
