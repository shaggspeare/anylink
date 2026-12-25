# Without Pro, saves stay on the iPhone

Decided on 2026-12-25. This ends the free web library of
[ADR 0002](0002-free-libraries-stay-on-their-platform.md) and turns Pro, parked since 2026-11-15, back on. The rest of
ADR 0002 stands.

Without Pro, the iPhone app is the only place to save, and none of it is stored in Supabase. With Pro, the library is in
Supabase, and the iPhone and the web share it.

## Considered Options

- **Keep the free web library (ADR 0002)**: rejected. Free people would still have two libraries that never meet, and
  the web would store one for people who can't buy Pro there.
- **Close the web library when Pro ends**: rejected. What someone saved with Pro stays theirs to open, tidy and delete.
  Only adding to it stops.

## Consequences

- Every server action that adds a link or a collection refuses an account without Pro. The check is in each action
  (`src/lib/db/actions.ts`), because each one is a public endpoint. `actions.test.ts` fails when one is missing.
- Anyone can still make an account on the web, but without Pro it has nothing to save into. The web app says that the
  library is on the iPhone and what Pro adds, and every way to add something opens the Pro dialog.
- A signed-out visitor can still try the web app: the sample library and two saves of their own, kept in that browser.
  Signing in with Pro moves those two into the account. Without Pro they wait in the browser.
- Pro is sold from version 1.0 on, at $2.99 a month or $19.99 a year. There's no lifetime purchase in 1.0.
- The Chrome extension needs Pro.
- An iPhone save refused because Pro has just ended isn't lost. It waits on the iPhone and lands in the local library
  that the lapse brings back.
- Saving for free is on one platform only. That's this decision, not a gap in feature parity (`CLAUDE.md`).
