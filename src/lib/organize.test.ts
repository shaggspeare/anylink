// Run: node --test src/lib/organize.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { moveBefore, pickFive, sortLinks, suggestCollection, suggestTags, suggestThemes } from "./organize.ts";
import type { Collection, LinkItem } from "./types.ts";

function link(partial: Partial<LinkItem> & { id: string }): LinkItem {
  return {
    url: `https://example.com/${partial.id}`,
    domain: "example.com",
    title: "Untitled",
    excerpt: "",
    tint: "#fff",
    stripe: "#000",
    initial: "E",
    contentType: "article",
    collectionId: "c1",
    tags: [],
    size: "M",
    status: "ready",
    createdAt: "2026-03-04T10:00:00.000Z",
    ...partial,
  };
}

const library: LinkItem[] = [
  link({ id: "a", title: "Bauhaus type", domain: "zed.com", tags: ["design"], position: 2 }),
  link({ id: "b", title: "Ambient css", domain: "alpha.com", tags: ["design", "css"], createdAt: "2025-01-01T10:00:00.000Z" }),
  link({ id: "c", title: "Colour theory", domain: "mid.com", tags: ["design"], position: 1 }),
  link({ id: "d", title: "Dead", tags: ["css"], archived: true }),
];

const ids = (sort: Parameters<typeof sortLinks>[1]) => sortLinks(library, sort).map((l) => l.id);

test("sorts by date, title and site", () => {
  assert.deepEqual(ids("newest"), ["a", "c", "d", "b"]);
  assert.deepEqual(ids("oldest"), ["b", "a", "c", "d"]);
  assert.deepEqual(ids("title"), ["b", "a", "c", "d"]);
  assert.deepEqual(ids("site"), ["b", "d", "c", "a"]);
});

test("manual order puts dragged links first, undragged fall back to newest", () => {
  // b and d never moved (position 0), so they lead — newest of the two first.
  assert.deepEqual(ids("manual"), ["d", "b", "c", "a"]);
});

test("moveBefore drops a card onto the slot it was dragged over", () => {
  assert.deepEqual(moveBefore(["a", "b", "c"], "c", "a"), ["c", "a", "b"]);
  assert.deepEqual(moveBefore(["a", "b", "c"], "a", "c"), ["b", "c", "a"]);
  assert.deepEqual(moveBefore(["a", "b", "c"], "a", "a"), ["a", "b", "c"]);
  assert.deepEqual(moveBefore(["a", "b", "c"], "a", "zz"), ["a", "b", "c"]);
});

test("tag suggestions merge crawler keywords with the library's own vocabulary", () => {
  const suggested = suggestTags(["typography"], ["design", "css", "pasta"], "A CSS grid guide for design work");
  assert.deepEqual(suggested, ["typography", "design", "css"]);
  assert.deepEqual(suggestTags([], [], "nothing"), []);
});

test("themes come from shared tags and skip collections that already exist", () => {
  const collections: Collection[] = [{ id: "c1", name: "Inbox", color: "#000" }];
  assert.deepEqual(suggestThemes(library, collections), [
    { name: "Design", query: "#design", count: 3 },
  ]);
  // Already saved as a smart collection → no longer suggested.
  const saved: Collection[] = [...collections, { id: "c2", name: "Design", color: "#000", isSmart: true, smartQuery: "#design" }];
  assert.deepEqual(suggestThemes(library, saved), []);
});

test("Sort Unsorted suggests the folder sharing the most tags, then the most same-site links", () => {
  const folders: Collection[] = [
    { id: "inbox", name: "Unsorted", color: "#000", isInbox: true },
    { id: "design", name: "Design", color: "#000" },
    { id: "news", name: "News", color: "#000" },
  ];
  const lib = [
    link({ id: "1", collectionId: "design", tags: ["css", "type"] }),
    link({ id: "2", collectionId: "news", tags: ["css"], domain: "site.com" }),
    link({ id: "3", collectionId: "news", domain: "site.com" }),
  ];
  const incoming = link({ id: "new", collectionId: "inbox", tags: ["CSS", "type"], domain: "site.com" });
  assert.equal(suggestCollection(incoming, lib, folders)?.id, "design");
  // No shared tags: same-site links break the tie.
  assert.equal(suggestCollection({ ...incoming, tags: [] }, lib, folders)?.id, "news");
  // Nothing in common at all: no guess.
  assert.equal(suggestCollection({ ...incoming, tags: [], domain: "x.org" }, lib, folders), undefined);
});

for (const sort of ["newest", "oldest", "title", "site", "manual"] as const) {
  test(`pins precede every other link in ${sort} order without changing the remaining order`, () => {
    const pinned = library.map((l) => ({ ...l, pinned: l.id === "b" || l.id === "c" }));
    const original = sortLinks(library, sort);
    const result = sortLinks(pinned, sort);
    assert.deepEqual(result.slice(0, 2).map((l) => l.id), original.filter((l) => l.id === "b" || l.id === "c").map((l) => l.id));
    assert.deepEqual(result.slice(2).map((l) => l.id), original.filter((l) => l.id !== "b" && l.id !== "c").map((l) => l.id));
    assert.deepEqual(sortLinks(pinned.map((l) => ({ ...l, pinned: false })), sort).map((l) => l.id), original.map((l) => l.id));
    assert.equal(pinned[0].id, "a");
  });
}

test("five saves: the two newest, then older ones that change by the week", () => {
  const unopened = Array.from({ length: 12 }, (_, i) =>
    link({ id: `${i}-save`, createdAt: `2026-01-${String(28 - i).padStart(2, "0")}T00:00:00.000Z` })
  );
  const skipped = [
    link({ id: "opened", openedAt: "2026-02-02T00:00:00.000Z", createdAt: "2026-03-01T00:00:00.000Z" }),
    link({ id: "archived", archived: true, createdAt: "2026-03-01T00:00:00.000Z" }),
    link({ id: "note", contentType: "note", url: "", createdAt: "2026-03-01T00:00:00.000Z" }),
    link({ id: "dead", httpStatus: 404, createdAt: "2026-03-01T00:00:00.000Z" }),
  ];
  const week = (n: number) => pickFive([...skipped, ...unopened], n * 604_800_000).map((l) => l.id);
  // FiveModelTests on iOS expects the same ids.
  assert.deepEqual(week(2973), ["0-save", "1-save", "10-save", "2-save", "5-save"]);
  assert.deepEqual(week(2973.9), week(2973));
  assert.notDeepEqual(week(2974), week(2973));
  assert.equal(pickFive(unopened.slice(0, 3), 0).length, 3);
});
