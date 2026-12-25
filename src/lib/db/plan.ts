import { and, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "./client";
import { users } from "./schema";
import { planAfter, PRO_FOR_EVERYONE, purchaseOwner, type PlanEvent } from "../plan";

/** `isPro` (../plan.ts) in SQL over `users`, for queries that pick accounts in bulk: the crons and share links. */
export const proAccounts = PRO_FOR_EVERYONE
  ? sql`true`
  : and(eq(users.plan, "pro"), or(isNull(users.planExpiresAt), gt(users.planExpiresAt, sql`now()`)));

/** Records a verified App Store event (`planAfter`) on the account its purchase belongs to (`purchaseOwner`). `boughtFor`
 * is the account in the transaction's `appAccountToken`; `signedIn` posted it, and is left out for Apple's notifications.
 * False, with nothing recorded, when no account has the purchase or it isn't the signed-in one's. */
export async function applyPlanEvent(boughtFor: string, event: PlanEvent, signedIn?: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    // One event per purchase at a time: the app's post and Apple's notification can't interleave, and two accounts can't
    // both take a purchase over.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${event.purchase}, 0))`);
    // ponytail: plan_transaction has no index, so this reads every account; add one when there are many thousands.
    const accounts = await tx
      .select({
        id: users.id,
        plan: users.plan,
        planProduct: users.planProduct,
        planExpiresAt: users.planExpiresAt,
        planTransaction: users.planTransaction,
        planRevoked: users.planRevoked,
      })
      .from(users)
      .where(or(eq(users.id, boughtFor), eq(users.planTransaction, event.purchase), signedIn ? eq(users.id, signedIn) : undefined))
      .orderBy(desc(users.planExpiresAt))
      .for("update");
    const owner = purchaseOwner(boughtFor, event, accounts, signedIn);
    if (!owner) return false;
    const { id, ...row } = owner;
    const next = planAfter(row, event);
    if (next) await tx.update(users).set(next).where(eq(users.id, id));
    return true;
  });
}
