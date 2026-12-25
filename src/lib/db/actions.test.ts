import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Without Pro, saves live only on the iPhone (docs/adr/0003). Every action is a public endpoint, so each one that adds
// links or collections has to refuse on its own. actions.ts needs Next to run, so this reads its source.
test("every action that adds links or collections checks for Pro before it writes", () => {
  const source = readFileSync(new URL("./actions.ts", import.meta.url), "utf8");
  const adding = source
    .split(/^export async function /m)
    .slice(1)
    .filter((action) => /\.insert\(schema\.(links|collections)\)/.test(action));
  assert.ok(adding.length >= 9, `found only ${adding.length}`);
  for (const action of adding) {
    const gate = action.indexOf("if (!isPro(await currentPlan())) return PRO_REQUIRED;");
    assert.ok(gate !== -1 && gate < action.indexOf(".insert("), `${action.split("(")[0]} has no Pro check`);
  }
});
