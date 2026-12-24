import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import { afterEach, test } from "node:test";
import { appleClientSecret, revokeApple } from "./apple-revoke.ts";

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Answers as Apple does for a code of `sub`'s, and records the calls. */
function apple(sub: string) {
  const calls: { path: string; fields: URLSearchParams }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ path: new URL(url).pathname, fields: init.body as URLSearchParams });
    const id = Buffer.from(JSON.stringify({ sub })).toString("base64url");
    return Response.json({ refresh_token: "refresh", id_token: `h.${id}.s` });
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

test("revokes the account's own grant", async () => {
  const calls = apple("me");
  await revokeApple("code", "me");
  assert.deepEqual(calls.map((c) => c.path), ["/auth/token", "/auth/revoke"]);
  assert.equal(calls[1].fields.get("token"), "refresh");
});

test("leaves another Apple Account's grant alone", async () => {
  const calls = apple("someone-else");
  await assert.rejects(revokeApple("code", "me"));
  assert.deepEqual(calls.map((c) => c.path), ["/auth/token"]);
});
