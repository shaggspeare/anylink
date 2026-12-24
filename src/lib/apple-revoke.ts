import { createPrivateKey, sign } from "node:crypto";

/** Deleting an account has to end its Sign in with Apple grant too (App Store 5.1.1(v)). The iOS app asks Apple for a
 * fresh authorization code as it deletes, so no Apple token is ever stored. */

const TEAM_ID = "376HNWM383";
/** The iOS app's bundle id: codes from its Apple sheet are issued to it. */
const CLIENT_ID = "com.shaggspeare.anylink";

const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** Apple's client secret: a short-lived ES256 JWT signed with the Sign in with Apple key. */
export function appleClientSecret(key: string, keyId: string, now = Math.floor(Date.now() / 1000)): string {
  const body = `${b64({ alg: "ES256", kid: keyId })}.${b64({
    iss: TEAM_ID,
    iat: now,
    exp: now + 300,
    aud: "https://appleid.apple.com",
    sub: CLIENT_ID,
  })}`;
  // Vercel keeps a pasted key's line breaks; one pasted on a single line has "\n" instead.
  const privateKey = createPrivateKey(key.replace(/\\n/g, "\n"));
  return `${body}.${sign("sha256", Buffer.from(body), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

async function post(path: string, fields: Record<string, string>): Promise<Response> {
  const res = await fetch(`https://appleid.apple.com/auth/${path}`, {
    method: "POST",
    body: new URLSearchParams(fields),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Apple /auth/${path} answered ${res.status}`);
  return res;
}

/** Ends the grant `code` belongs to, if it's `appleId`'s: the iPhone may be signed in to someone else's Apple Account,
 * whose own AnyLink grant has to survive. Throws when Apple refuses or the key isn't set. */
export async function revokeApple(code: string, appleId: string): Promise<void> {
  const { APPLE_SIGN_IN_KEY: key, APPLE_SIGN_IN_KEY_ID: keyId } = process.env;
  if (!key || !keyId) throw new Error("APPLE_SIGN_IN_KEY or APPLE_SIGN_IN_KEY_ID isn't set");
  const client = { client_id: CLIENT_ID, client_secret: appleClientSecret(key, keyId) };

  const tokens = await (await post("token", { ...client, grant_type: "authorization_code", code })).json();
  // Straight from Apple over TLS, so its signature needs no check.
  const { sub } = JSON.parse(Buffer.from(String(tokens.id_token).split(".")[1] ?? "", "base64url").toString());
  if (sub !== appleId) throw new Error("The code is for another Apple Account");
  await post("revoke", { ...client, token: tokens.refresh_token, token_type_hint: "refresh_token" });
}
