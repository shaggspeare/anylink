const MARK = "refused:";

/** The server turned something down, and `message` tells the person why, in their language. A production build strips
 * what a Server Action throws down to its digest, and keeps a digest the error already has, so the text rides there
 * too. The iPhone app gets `message` (api/v1/actions). */
export class Refusal extends Error {
  digest = MARK + this.message;
}

/** Why the server refused, or undefined when it simply failed. Show your own "Couldn't…" then, never `err.message`:
 * in production that's React's text. */
export function refusalText(err: unknown): string | undefined {
  const digest = (err as { digest?: unknown } | null | undefined)?.digest;
  return typeof digest === "string" && digest.startsWith(MARK) ? digest.slice(MARK.length) : undefined;
}
