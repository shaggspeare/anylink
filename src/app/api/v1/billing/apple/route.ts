import { purchaseEvent } from "@/lib/billing/apple";
import { currentUser } from "@/lib/db/current-user";
import { applyPlanEvent } from "@/lib/db/plan";

/** `{ jws }`: a StoreKit transaction from the iOS app, after a purchase, for a renewal it saw, or on Restore. Answers
 * `{ ok: true }` once it's on the account; only this signed-in call can move an account onto a purchase. A refusal is
 * never a 401, which signs iOS out: 403 `{ ok: false, reason }` with `signed-out`, `environment` (not accepted here),
 * `invalid` (didn't verify) or `product` (not Pro), 409 `account` (it's another account's, and the paywall says so), or
 * 503 `retry` when Apple's revocation check couldn't be reached. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return refuse("signed-out");
  const body = await request.json().catch(() => null);
  const result = await purchaseEvent(typeof body?.jws === "string" ? body.jws : "");
  if (typeof result === "string") return refuse(result);
  const { boughtFor, event } = result;
  const recorded = await applyPlanEvent(boughtFor, event, user.id);
  // Shows how old the copies Restore sends are: `purchaseOwner` only hands over a fresh one.
  if (boughtFor !== user.id) console.info("Purchase of another account", recorded ? "recorded" : "refused", "signed", new Date(event.signedAt).toISOString());
  return recorded ? Response.json({ ok: true }) : refuse("account");
}

function refuse(reason: string) {
  return Response.json({ ok: false, reason }, { status: reason === "retry" ? 503 : reason === "account" ? 409 : 403 });
}
