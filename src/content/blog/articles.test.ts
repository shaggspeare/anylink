import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { LOCALES, localePath } from "../../i18n/locales.ts";

const read = (locale: string, file: string) => readFileSync(new URL(`./${locale}/${file}`, import.meta.url), "utf8");
/** Block tags in order, so no step, heading or table cell gets lost in translation. */
const blocks = (s: string) => [...s.matchAll(/<(h2|h3|p|ul|ol|li|table|tr|th|td|Availability)\b/g)].map((m) => m[1]);
/** Links may swap places inside a sentence. */
const links = (s: string) => [...s.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).sort();

for (const file of readdirSync(new URL("./en/", import.meta.url))) {
  const en = read("en", file);
  for (const l of LOCALES.filter((l) => l !== "en")) {
    test(`${l}/${file} matches the English article`, () => {
      const s = read(l, file);
      assert.deepEqual(blocks(s), blocks(en));
      assert.deepEqual(links(s), links(en).map((h) => (h.startsWith("/") ? localePath(l, h) : h)).sort());
      for (const name of ["title", "metaTitle", "description"]) assert.match(s, new RegExp(`export const ${name} =\\s+"`));
    });
  }
}
