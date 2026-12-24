// Run: node --test src/lib/refusal.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createReactServerErrorHandler } from "next/dist/server/app-render/create-error-handler.js";
import { Refusal, refusalText } from "./refusal.ts";

/** A thrown action error as a production page gets it: React's text, and whatever digest Next itself picks. If an
 * upgrade makes Next pick its own over ours, this is where it shows. */
const arrive = (thrown: unknown) =>
  Object.assign(new Error("Minified React error #441"), {
    digest: createReactServerErrorHandler(false, false, new Map(), () => {})(thrown),
  });

test("a refusal's reason reaches the page, and no other error's text does", () => {
  const refusal = new Refusal("Diese Notiz ist zu lang.");
  assert.equal(refusalText(arrive(refusal)), "Diese Notiz ist zu lang.");
  assert.equal(refusalText(refusal), "Diese Notiz ist zu lang.", "thrown on the page itself: the guest limit");
  assert.equal(refusal.message, "Diese Notiz ist zu lang.", "what the iPhone app is answered");

  assert.equal(refusalText(arrive(new Error("duplicate key value violates unique constraint"))), undefined);
  assert.equal(refusalText(new TypeError("Failed to fetch")), undefined);
  assert.equal(refusalText(undefined), undefined);
});
