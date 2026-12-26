import type { Collection, LinkItem } from "./types";
// explicit extension so `node --test` resolves it without a bundler
import { msg } from "../i18n/translate.ts";
import { isBrokenStatus } from "./link-health.ts";

/** Ordering, tag suggestions and theme detection — the three things that decide how a
 * library arranges itself. Pure functions so `organize.test.ts` can run them on node. */

export type Sort = "newest" | "oldest" | "title" | "site" | "manual";

export const SORT_LABELS: Record<Sort, string> = {
  newest: msg("Newest first"),
  oldest: msg("Oldest first"),
  title: msg("Title A–Z"),
  site: msg("Site A–Z"),
  manual: msg("My order"),
};

const newestFirst = (a: LinkItem, b: LinkItem) => b.createdAt.localeCompare(a.createdAt);

/** Manual order is one `position` per link with newest-first as the tie-break, so links
 * nobody has dragged yet keep the default ordering instead of collapsing into a heap. */
export function sortLinks(links: LinkItem[], sort: Sort): LinkItem[] {
  return [...links].sort((a, b) => {
    const pinOrder = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    if (pinOrder) return pinOrder;
    switch (sort) {
      case "title":
        return a.title.localeCompare(b.title);
      case "site":
        return a.domain.localeCompare(b.domain) || newestFirst(a, b);
      case "manual":
        return (a.position ?? 0) - (b.position ?? 0) || newestFirst(a, b);
      case "oldest":
        return newestFirst(b, a);
      default:
        return newestFirst(a, b);
    }
  });
}

/** Drop `dragId` onto the slot `overId` currently occupies — the whole drag-and-drop model. */
export function moveBefore(ids: string[], dragId: string, overId: string): string[] {
  const from = ids.indexOf(dragId);
  const to = ids.indexOf(overId);
  if (from === -1 || to === -1 || from === to) return ids;
  const next = [...ids];
  next.splice(from, 1);
  next.splice(to, 0, dragId);
  return next;
}

/** Tags worth offering for a page: whatever the crawler pulled out of its metadata,
 * then any tag already in the library that the page's own words mention. */
export function suggestTags(
  crawled: string[],
  libraryTags: string[],
  text: string,
  limit = 8
): string[] {
  const haystack = text.toLowerCase();
  const mentioned = libraryTags.filter((t) => haystack.includes(t.toLowerCase()));
  return Array.from(new Set([...crawled, ...mentioned].map((t) => t.trim()).filter(Boolean))).slice(
    0,
    limit
  );
}

const MIN_THEME_LINKS = 3;

export type Theme = { name: string; query: string; count: number };

/** A tag that enough links share is a theme worth its own collection. Offered as a smart
 * collection (`#tag`) so it keeps filling itself; anything already saved drops out. */
export function suggestThemes(
  links: LinkItem[],
  collections: Collection[],
  limit = 4
): Theme[] {
  const taken = new Set(
    collections.flatMap((c) => [c.name.toLowerCase(), (c.smartQuery ?? "").toLowerCase()])
  );
  const counts = new Map<string, number>();
  for (const link of links) {
    if (link.archived) continue;
    for (const tag of link.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .filter(
      ([tag, n]) =>
        n >= MIN_THEME_LINKS && !taken.has(tag.toLowerCase()) && !taken.has(`#${tag.toLowerCase()}`)
    )
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tag, count]) => ({
      name: tag.charAt(0).toUpperCase() + tag.slice(1),
      query: `#${tag}`,
      count,
    }));
}

/** Sort Unsorted's guess: the folder whose links share the most tags with this one, ties
 * broken by how many of its links come from the same site. None when nothing overlaps.
 * Same rule as iOS `LibraryStore.suggestedCollection`. */
export function suggestCollection(
  link: LinkItem,
  links: LinkItem[],
  collections: Collection[]
): Collection | undefined {
  const wanted = new Set(link.tags.map((t) => t.toLowerCase()));
  let best: { shared: number; sameSite: number; c: Collection } | undefined;
  for (const c of collections) {
    if (c.isInbox || c.isSmart) continue;
    let shared = 0;
    let sameSite = 0;
    for (const l of links) {
      if (l.collectionId !== c.id || l.id === link.id || l.archived) continue;
      shared += l.tags.filter((t) => wanted.has(t.toLowerCase())).length;
      if (l.domain === link.domain) sameSite += 1;
    }
    const beats = best
      ? shared > best.shared || (shared === best.shared && sameSite > best.sameSite)
      : shared > 0 || sameSite > 0;
    if (beats) best = { shared, sameSite, c };
  }
  return best?.c;
}

const FIVE = 5;
const FIVE_NEW = 2;
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** FNV-1a: the same few links, on the web and the iPhone, for a whole week. */
function weeklyRank(week: number, id: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(`${week}:${id}`)) hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  return hash;
}

/** "Five saves": pages nobody has opened yet, the two newest and three older ones that change every week. Notes and
 * images have nothing to open, and dead links nothing to read. Same rule as iOS `FiveModel.pick`. */
export function pickFive(links: LinkItem[], now: number): LinkItem[] {
  const week = Math.floor(now / WEEK_MS);
  const unopened = links
    .filter(
      (l) =>
        !l.openedAt && !l.archived && !l.deleted && l.url && l.contentType !== "note" && l.contentType !== "image" && !isBrokenStatus(l.httpStatus)
    )
    .sort(newestFirst);
  const older = unopened.slice(FIVE_NEW).sort((a, b) => weeklyRank(week, a.id) - weeklyRank(week, b.id));
  return [...unopened.slice(0, FIVE_NEW), ...older].slice(0, FIVE);
}
