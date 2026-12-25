// Run: node --test src/lib/billing/apple.test.ts
// Offline: the notification and purchase tests stub Apple's verifier; the real one is only fed data it rejects (or,
// for Xcode, never checks) before any network call.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { VerificationException, VerificationStatus } from "@apple/app-store-server-library";
import { appleVerifier, handleNotification, PRODUCTS, purchaseEvent, type Verifier } from "./apple.ts";
import { isPro, planAfter, PRO_FOR_EVERYONE, purchaseOwner, type PlanEvent, type StoredPlan } from "../plan.ts";

const USER = "0b6f4a1e-9c2d-4f7a-8e3b-5d1c2a9f7e60";
const OTHER = "7f3e2d1c-0b9a-4c8d-9e7f-6a5b4c3d2e1f";
const THIRD = "3c9d8e7f-1a2b-4c3d-8e4f-5a6b7c8d9e0f";
const PURCHASE = "2000000000000001";
const TRANSACTION = "2000000000000002";
const bought = Date.UTC(2026, 10, 1);
const expires = Date.UTC(2026, 11, 1);
const grace = Date.UTC(2026, 11, 17);
const refunded = Date.UTC(2026, 10, 9);
/** When Apple signed the transaction, and when it signed the notification carrying it. */
const signed = Date.UTC(2026, 10, 1, 12);
const sent = Date.UTC(2026, 10, 20);
const day = 24 * 60 * 60 * 1000;
const week = 7 * day;

/** The stub's "signed" data is plain JSON: verifying it is parsing it. */
const stub = (fail?: VerificationStatus): Verifier => ({
  verifyAndDecodeNotification: async (p) => {
    if (fail !== undefined) throw new VerificationException(fail);
    return JSON.parse(p);
  },
  verifyAndDecodeTransaction: async (t) => JSON.parse(t),
  verifyAndDecodeRenewalInfo: async (r) => JSON.parse(r),
});

const tx = (fields: object = {}) =>
  JSON.stringify({
    transactionId: TRANSACTION,
    originalTransactionId: PURCHASE,
    productId: PRODUCTS.monthly,
    appAccountToken: USER,
    purchaseDate: bought,
    expiresDate: expires,
    signedDate: signed,
    environment: "Production",
    ...fields,
  });
const lifetimeTx = (fields: object = {}) =>
  tx({ transactionId: PURCHASE, productId: PRODUCTS.lifetime, expiresDate: undefined, ...fields });
const notification = (notificationType: string, data: object = {}, subtype?: string) =>
  JSON.stringify({ notificationType, subtype, signedDate: sent, data: { signedTransactionInfo: tx(), ...data } });
const renewal = JSON.stringify({ gracePeriodExpiresDate: grace });

async function deliver(payload: string, verifier: Verifier | null = stub()) {
  const applied: [string, PlanEvent][] = [];
  const status = await handleNotification(payload, async (userId, event) => void applied.push([userId, event]), () => verifier);
  return { status, applied };
}

type From = PlanEvent["from"];
type Extra = { product?: string; refundKey?: string; signedAt?: number; reversal?: boolean; refund?: boolean; purchasedAt?: Date };
const about = (from: From, extra: Extra) => ({
  from,
  purchase: PURCHASE,
  refundKey: extra.refundKey ?? TRANSACTION,
  product: extra.product ?? PRODUCTS.monthly,
  signedAt: extra.signedAt ?? signed,
});
const grant = (from: From, until: number | null, extra: Extra = {}): PlanEvent => ({
  ...about(from, extra),
  kind: "grant",
  until: until === null ? null : new Date(until),
  purchasedAt: extra.purchasedAt ?? new Date(bought),
  ...(extra.reversal ? { reversal: true } : {}),
});
const end = (from: From, covered: number | null, at: number, extra: Extra = {}): PlanEvent => ({
  ...about(from, extra),
  kind: "end",
  covered: covered === null ? null : new Date(covered),
  at: new Date(at),
  ...(extra.refund ? { refund: true } : {}),
});
const lifetime = { product: PRODUCTS.lifetime, refundKey: PURCHASE };

test("notifications: each handled type is Apple's news about the purchase in the transaction", async () => {
  const table: [string, string, PlanEvent][] = [
    ["subscribed", notification("SUBSCRIBED", {}, "INITIAL_BUY"), grant("apple", expires)],
    ["renewed", notification("DID_RENEW"), grant("apple", expires)],
    ["auto-renew turned off", notification("DID_CHANGE_RENEWAL_STATUS", {}, "AUTO_RENEW_DISABLED"), grant("apple", expires)],
    [
      "upgraded: the same purchase, a new product",
      notification("DID_CHANGE_RENEWAL_PREF", { signedTransactionInfo: tx({ productId: PRODUCTS.yearly }) }, "UPGRADE"),
      grant("apple", expires, { product: PRODUCTS.yearly }),
    ],
    ["billing failed, in grace", notification("DID_FAIL_TO_RENEW", { signedRenewalInfo: renewal }, "GRACE_PERIOD"), grant("apple", grace)],
    ["expired", notification("EXPIRED", {}, "VOLUNTARY"), end("apple", expires, expires)],
    ["grace ran out", notification("GRACE_PERIOD_EXPIRED", { signedRenewalInfo: renewal }), end("apple", grace, grace)],
    [
      "refunded: recorded under the transaction, signed when Apple sent it",
      notification("REFUND", { signedTransactionInfo: tx({ revocationDate: refunded }) }),
      end("apple", expires, refunded, { signedAt: sent, refund: true }),
    ],
    [
      "family sharing revoked",
      notification("REVOKE", { signedTransactionInfo: tx({ revocationDate: refunded }) }),
      end("apple", expires, refunded, { signedAt: sent, refund: true }),
    ],
    [
      "lifetime refunded: recorded under the purchase",
      notification("REFUND", { signedTransactionInfo: lifetimeTx({ revocationDate: refunded }) }),
      end("apple", null, refunded, { ...lifetime, signedAt: sent, refund: true }),
    ],
    ["refund reversed", notification("REFUND_REVERSED"), grant("apple", expires, { signedAt: sent, reversal: true })],
    [
      "a sandbox renewal is labelled",
      notification("DID_RENEW", { signedTransactionInfo: tx({ environment: "Sandbox" }) }),
      grant("apple", expires, { product: `sandbox:${PRODUCTS.monthly}` }),
    ],
  ];
  for (const [why, payload, event] of table) {
    const { status, applied } = await deliver(payload);
    assert.equal(status, 200, why);
    assert.deepEqual(applied, [[USER, event]], why);
  }
});

test("notifications: other types, missing data and foreign products are a 200 that changes nothing", async () => {
  const table: [string, string][] = [
    ["a type nobody acts on", notification("PRICE_INCREASE", {}, "PENDING")],
    ["a test notification", JSON.stringify({ notificationType: "TEST" })],
    ["billing failed with no grace period", notification("DID_FAIL_TO_RENEW")],
    ["bought without an account token", notification("DID_RENEW", { signedTransactionInfo: tx({ appAccountToken: undefined }) })],
    ["a token that isn't a user id", notification("DID_RENEW", { signedTransactionInfo: tx({ appAccountToken: "not-a-uuid" }) })],
    ["another app's product", notification("DID_RENEW", { signedTransactionInfo: tx({ productId: "com.example.coins" }) })],
    ["a transaction without ids", notification("DID_RENEW", { signedTransactionInfo: tx({ originalTransactionId: undefined }) })],
  ];
  for (const [why, payload] of table) assert.deepEqual(await deliver(payload), { status: 200, applied: [] }, why);
});

test("notifications: unverified is a 403, an unreachable revocation check a 503, a failed write throws", async () => {
  assert.deepEqual(await deliver(notification("DID_RENEW"), stub(VerificationStatus.VERIFICATION_FAILURE)), { status: 403, applied: [] });
  assert.deepEqual(await deliver(notification("DID_RENEW"), stub(VerificationStatus.RETRYABLE_VERIFICATION_FAILURE)), { status: 503, applied: [] });
  assert.deepEqual(await deliver(notification("DID_RENEW"), null), { status: 403, applied: [] });
  const failing = handleNotification(notification("DID_RENEW"), async () => { throw new Error("database down"); }, () => stub());
  await assert.rejects(failing, /database down/);
});

test("purchases: what a transaction does, and the account it was bought for", async () => {
  const verify = () => stub();
  const mine = (event: PlanEvent) => ({ boughtFor: USER, event });
  assert.deepEqual(await purchaseEvent(tx(), verify), mine(grant("app", expires)));
  assert.deepEqual(await purchaseEvent(tx({ appAccountToken: USER.toUpperCase() }), verify), mine(grant("app", expires)), "token case doesn't matter");
  assert.equal(await purchaseEvent(tx({ appAccountToken: undefined }), verify), "account");
  assert.equal(await purchaseEvent(tx({ appAccountToken: "not-a-uuid" }), verify), "account");
  assert.equal(await purchaseEvent(tx({ productId: "com.example.coins" }), verify), "product");
  assert.equal(await purchaseEvent(tx({ expiresDate: undefined }), verify), "product", "a subscription needs an expiry");
  assert.equal(await purchaseEvent(tx({ transactionId: undefined }), verify), "product", "a transaction needs its ids");
  assert.deepEqual(await purchaseEvent(lifetimeTx(), verify), mine(grant("app", null, lifetime)));
  assert.deepEqual(
    await purchaseEvent(tx({ revocationDate: refunded }), verify),
    mine(end("app", expires, refunded, { refund: true })),
    "a refunded transaction the app saw ends Pro and goes on the log"
  );
  const failing = (status: VerificationStatus): Verifier => ({
    ...stub(),
    verifyAndDecodeTransaction: async () => {
      throw new VerificationException(status);
    },
  });
  assert.equal(await purchaseEvent(tx(), () => failing(VerificationStatus.VERIFICATION_FAILURE)), "invalid");
  assert.equal(await purchaseEvent(tx(), () => failing(VerificationStatus.RETRYABLE_VERIFICATION_FAILURE)), "retry");
  assert.equal(await purchaseEvent(tx(), () => null), "environment");
});

test("purchases: sandbox is labelled, and a sandbox lifetime lasts a week from its purchase", async () => {
  const verify = () => stub();
  assert.deepEqual(
    await purchaseEvent(tx({ environment: "Sandbox" }), verify),
    { boughtFor: USER, event: grant("app", expires, { product: `sandbox:${PRODUCTS.monthly}` }) }
  );
  const sandboxLifetime = grant("app", bought + week, { ...lifetime, product: `sandbox:${PRODUCTS.lifetime}` });
  assert.deepEqual(await purchaseEvent(lifetimeTx({ environment: "Sandbox" }), verify), { boughtFor: USER, event: sandboxLifetime });
  // Posting it again later, newly signed, can't stretch the week.
  assert.deepEqual(await purchaseEvent(lifetimeTx({ environment: "Sandbox", signedDate: sent }), verify), {
    boughtFor: USER,
    event: { ...sandboxLifetime, signedAt: sent },
  });
});

const free: StoredPlan = { plan: "free", planProduct: null, planExpiresAt: null, planTransaction: null, planRevoked: [] };

/** Accounts' plans, changed the way the routes change them: the app's posts and Apple's notifications, in order. */
function accounts(...ids: string[]) {
  const rows = new Map(ids.map((id) => [id, free]));
  /** `applyPlanEvent` (db/plan.ts) without the database. */
  const apply = async (boughtFor: string, event: PlanEvent, signedIn?: string, now?: number) => {
    const read = [...rows].map(([id, row]) => ({ id, ...row }));
    const theirs = read.filter((a) => a.id === boughtFor || a.id === signedIn || a.planTransaction === event.purchase);
    const owner = purchaseOwner(boughtFor, event, theirs, signedIn, now);
    if (!owner) return false;
    const { id, ...row } = owner;
    rows.set(id, planAfter(row, event) ?? row);
    return true;
  };
  return {
    row: (id = USER) => rows.get(id)!,
    remove: (id: string) => rows.delete(id),
    /** The signed-in account `id` posts a transaction at `now`. Whether the server took it. */
    post: async (jws: string, id = USER, now?: number) => {
      const result = await purchaseEvent(jws, () => stub());
      if (typeof result === "string") assert.fail(result);
      return apply(result.boughtFor, result.event, id, now);
    },
    notify: async (payload: string) => assert.equal(await handleNotification(payload, apply, () => stub()), 200),
  };
}

// While Pro is parked every account reads as Pro, so a refund can't show; nothing is sold then either.
test("end to end (H1): a refunded lifetime's old receipt never brings Pro back", { skip: PRO_FOR_EVERYONE && "Pro is parked" }, async () => {
  const a = accounts(USER);
  const receipt = lifetimeTx();
  await a.post(receipt);
  assert.equal(isPro(a.row(), new Date(bought)), true);
  await a.notify(notification("REFUND", { signedTransactionInfo: lifetimeTx({ revocationDate: refunded }) }));
  assert.equal(isPro(a.row(), new Date(refunded)), false);
  // Any monthly purchase, even a lapsed one, moves the account onto it; then the lifetime's receipt is sent again.
  await a.post(tx({ transactionId: "3000000000000002", originalTransactionId: "3000000000000001", expiresDate: bought + week }));
  await a.post(receipt);
  assert.equal(a.row().planTransaction, "3000000000000001");
  assert.equal(isPro(a.row(), new Date(bought + 2 * week)), false);
  // Refunded before the app ever posted it: the receipt grants nothing either.
  const b = accounts(USER);
  await b.notify(notification("REFUND", { signedTransactionInfo: lifetimeTx({ revocationDate: refunded }) }));
  await b.post(receipt);
  assert.equal(isPro(b.row(), new Date(refunded)), false);
});

test("end to end (M1): Apple's news only touches the purchase the account is on", async () => {
  const a = accounts(USER);
  // The first notification can beat the app's post; it's ignored, and the post then grants.
  await a.notify(notification("SUBSCRIBED", {}, "INITIAL_BUY"));
  assert.equal(a.row().plan, "free");
  await a.post(tx());
  assert.deepEqual([a.row().plan, a.row().planTransaction], ["pro", PURCHASE]);
  // A renewal of the same purchase keeps Pro going.
  const renewal = { transactionId: "2000000000000003", purchaseDate: expires, expiresDate: expires + 4 * week };
  await a.notify(notification("DID_RENEW", { signedTransactionInfo: tx(renewal) }));
  assert.equal(isPro(a.row(), new Date(expires + week)), true);
  // Someone else's purchase, sent under this account's id, can't end it: expiry and refund alike.
  const theirs = { transactionId: "9000000000000002", originalTransactionId: "9000000000000001" };
  await a.notify(notification("EXPIRED", { signedTransactionInfo: tx(theirs) }));
  await a.notify(notification("REFUND", { signedTransactionInfo: tx({ ...theirs, revocationDate: refunded }) }));
  assert.equal(isPro(a.row(), new Date(expires + week)), true);
  // Its own refund does.
  await a.notify(notification("REFUND", { signedTransactionInfo: tx({ ...renewal, revocationDate: expires + 1 }) }));
  assert.equal(a.row().plan, "free");
});

test("end to end: a purchase moves to another account only once the one it was bought for is deleted", async () => {
  const a = accounts(USER, OTHER, THIRD);
  assert.equal(await a.post(tx()), true);
  assert.equal(await a.post(tx(), OTHER, signed), false, "it's USER's");

  a.remove(USER);
  assert.equal(await a.post(tx(), OTHER, signed + day), false, "a day-old copy");
  assert.deepEqual(a.row(OTHER), free);
  assert.equal(await a.post(tx(), OTHER, signed + day - 1), true);
  assert.deepEqual([a.row(OTHER).plan, a.row(OTHER).planTransaction], ["pro", PURCHASE]);
  assert.equal(await a.post(tx(), THIRD, signed), false, "one account at a time");
  assert.deepEqual(a.row(THIRD), free);

  // What follows still names USER. It reaches OTHER from Apple, and from OTHER's app however old the copy.
  const second = { transactionId: "2000000000000003", purchaseDate: expires, expiresDate: expires + 4 * week };
  await a.notify(notification("DID_RENEW", { signedTransactionInfo: tx(second) }));
  assert.equal(a.row(OTHER).planExpiresAt?.getTime(), expires + 4 * week);
  const third = { transactionId: "2000000000000004", purchaseDate: expires + 4 * week, expiresDate: expires + 8 * week };
  assert.equal(await a.post(tx(third), OTHER, expires + 5 * week), true);
  assert.equal(a.row(OTHER).planExpiresAt?.getTime(), expires + 8 * week);
  await a.notify(notification("REFUND", { signedTransactionInfo: tx({ ...third, revocationDate: expires + 5 * week }) }));
  assert.equal(a.row(OTHER).plan, "free");
  // Refunded, it's still OTHER's: nobody else gets Pro from a copy from before the refund.
  assert.equal(await a.post(tx(third), THIRD, signed), false);
});

test("end to end: Apple's news about a purchase no account has changes nothing", async () => {
  const a = accounts(OTHER);
  await a.notify(notification("DID_RENEW"));
  await a.notify(notification("REFUND", { signedTransactionInfo: tx({ revocationDate: refunded }) }));
  assert.deepEqual(a.row(OTHER), free);
});

/** A JWS shaped like a StoreKit transaction, with `chain` in its header and a signature nobody made. */
function forged(environment: string, chain: string[] = []) {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const payload = {
    transactionId: "2000000000000001",
    originalTransactionId: "2000000000000001",
    bundleId: "com.shaggspeare.anylink",
    productId: PRODUCTS.lifetime,
    purchaseDate: bought,
    originalPurchaseDate: bought,
    quantity: 1,
    type: "Non-Consumable",
    appAccountToken: USER,
    inAppOwnershipType: "PURCHASED",
    signedDate: bought,
    environment,
  };
  return `${part({ alg: "ES256", x5c: chain })}.${part(payload)}.${Buffer.from("not a signature").toString("base64url")}`;
}

function withEnv(vars: Record<string, string | undefined>, run: () => Promise<void>) {
  const saved = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  Object.assign(process.env, vars);
  for (const [k, v] of Object.entries(vars)) if (v === undefined) delete process.env[k];
  return run().finally(() => {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  });
}

test("the real verifier: which environments are accepted", () =>
  withEnv({ APPLE_APP_ID: undefined, APP_STORE_ALLOW_XCODE: undefined, NODE_ENV: undefined }, async () => {
    assert.ok(appleVerifier(forged("Sandbox")), "Sandbox always");
    assert.equal(appleVerifier(forged("Production")), null, "Production needs APPLE_APP_ID");
    assert.equal(appleVerifier(forged("Xcode")), null, "Xcode needs APP_STORE_ALLOW_XCODE=1");
    assert.equal(appleVerifier(forged("LocalTesting")), null);
    assert.equal(appleVerifier("garbage"), null);
    await withEnv({ APPLE_APP_ID: "6740000000", APP_STORE_ALLOW_XCODE: "1" }, async () => {
      assert.ok(appleVerifier(forged("Production")));
      // Nothing checks Xcode's signature, so a development server takes it only with the flag, labelled, for a week.
      assert.deepEqual(await purchaseEvent(forged("Xcode")), {
        boughtFor: USER,
        event: {
          from: "app",
          purchase: PURCHASE,
          refundKey: PURCHASE,
          product: `xcode:${PRODUCTS.lifetime}`,
          signedAt: bought,
          kind: "grant",
          until: new Date(bought + week),
          purchasedAt: new Date(bought),
        },
      });
      // A production build (any deployment, previews included) never takes it, flag or not.
      await withEnv({ NODE_ENV: "production" }, async () => {
        assert.equal(appleVerifier(forged("Xcode")), null);
        assert.equal(appleVerifier(forged("LocalTesting")), null);
        assert.equal(await purchaseEvent(forged("Xcode")), "environment");
      });
    });
  }));

test("the real verifier: a forged Sandbox transaction is refused, even with Apple's root as its chain", async () => {
  const root = readFileSync("src/lib/billing/apple-roots/AppleRootCA-G3.cer").toString("base64");
  const refused = async (jws: string, status: VerificationStatus) => {
    await assert.rejects(appleVerifier(jws)!.verifyAndDecodeTransaction(jws), (e: VerificationException) => e.status === status);
    assert.equal(await purchaseEvent(jws), "invalid");
  };
  // Apple's root is no App Store signing certificate, so the chain fails before any revocation check goes online.
  await refused(forged("Sandbox", [root, root, root]), VerificationStatus.VERIFICATION_FAILURE);
  // The library reports a short chain as INVALID_CERTIFICATE too.
  await refused(forged("Sandbox", [root]), VerificationStatus.INVALID_CERTIFICATE);
  await refused(forged("Sandbox", ["bm90", "YSBj", "ZXJ0"]), VerificationStatus.INVALID_CERTIFICATE);
});
