import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import { afterEach, test } from "node:test";
import { appleClientSecret, appleRefreshToken, revokeApple } from "./apple-revoke.ts";

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Answers as Apple would, and records the calls. */
function apple(answer: object, status = 200) {
  const calls: { path: string; fields: URLSearchParams }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ path: new URL(url).pathname, fields: init.body as URLSearchParams });
    return Response.json(answer, { status });
  }) as typeof fetch;
  process.env.APPLE_SIGN_IN_KEY = pem;
  process.env.APPLE_SIGN_IN_KEY_ID = "KEY";
  return calls;
}

test("the client secret is an ES256 JWT, from a key with real or escaped line breaks", () => {
  for (const key of [pem, pem.replace(/\n/g, "\\n")]) {
    const [head, body, signature] = appleClientSecret(key, "KEY", 1000).split(".");
    assert.deepEqual(JSON.parse(Buffer.from(head, "base64url").toString()), { alg: "ES256", kid: "KEY" });
    assert.equal(JSON.parse(Buffer.from(body, "base64url").toString()).exp, 1300);
    assert.ok(verify("sha256", Buffer.from(`${head}.${body}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url")));
  }
});

test("trades a sign-in's code for its refresh token", async () => {
  const calls = apple({ refresh_token: "refresh" });
  assert.equal(await appleRefreshToken("code"), "refresh");
  assert.deepEqual(calls.map((c) => [c.path, c.fields.get("code")]), [["/auth/token", "code"]]);
});

test("ends the grant with that token", async () => {
  const calls = apple({});
  await revokeApple("refresh");
  assert.deepEqual(calls.map((c) => [c.path, c.fields.get("token")]), [["/auth/revoke", "refresh"]]);
});

test("says why Apple refused", async () => {
  apple({ error: "invalid_client" }, 400);
  await assert.rejects(appleRefreshToken("code"), /answered 400: .*invalid_client/);
});
