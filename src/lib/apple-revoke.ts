import { createPrivateKey, sign } from "node:crypto";

/** Deleting an account has to end its Sign in with Apple grant too (App Store 5.1.1(v)). Only Apple's refresh token can do
 * that without asking them to sign in again, so signing in on iPhone sends its one-time code to be traded for one
 * (`keepAppleGrant`, db/actions.ts), and `deleteAccount` ends the grant with it. */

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

/** Throws when Apple refuses or the key isn't set. */
async function post(path: string, fields: Record<string, string>): Promise<Response> {
  const { APPLE_SIGN_IN_KEY: key, APPLE_SIGN_IN_KEY_ID: keyId } = process.env;
  if (!key || !keyId) throw new Error("APPLE_SIGN_IN_KEY or APPLE_SIGN_IN_KEY_ID isn't set");
  const res = await fetch(`https://appleid.apple.com/auth/${path}`, {
    method: "POST",
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: appleClientSecret(key, keyId), ...fields }),
    signal: AbortSignal.timeout(10_000),
  });
  // Apple's answer names the cause, such as a wrong key (`invalid_client`), and holds nothing secret.
  if (!res.ok) throw new Error(`Apple /auth/${path} answered ${res.status}: ${await res.text()}`);
  return res;
}

/** The refresh token behind a sign-in, for the one-time code Apple's sheet gave the app. A code lasts five minutes. */
export async function appleRefreshToken(code: string): Promise<string> {
  const { refresh_token } = await (await post("token", { grant_type: "authorization_code", code })).json();
  if (typeof refresh_token !== "string") throw new Error("Apple sent no refresh token");
  return refresh_token;
}

/** Ends the grant behind a refresh token. Apple answers 200 to any token, even a made-up one. */
export async function revokeApple(refreshToken: string): Promise<void> {
  await post("revoke", { token: refreshToken, token_type_hint: "refresh_token" });
}
