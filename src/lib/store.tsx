"use client";

import { createContext, startTransition, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ALL_COLLECTION_ID } from "./mock-data";
import * as actions from "./db/actions";
import { searchLinks } from "./search";
import type { ImportedLink } from "./import/parse";
import type { Priorities } from "./rank/group-links";
import type { CardSize, Collection, LinkItem } from "./types";
import { noteTitle } from "./linkify";
import { IMAGE_IDENTITY, NOTE_IDENTITY } from "./card-identity";
import { isPro, isProRefusal, PRO_FOR_EVERYONE, PRO_REQUIRED, proAware, type Plan } from "./plan";
import { Refusal, refusalText } from "./refusal";
import { AuthDialog } from "@/components/auth-panel";
import { useT } from "@/i18n/client";
import { ProDialog } from "@/components/pro-dialog";

type NewLinkInput = Omit<LinkItem, "id" | "createdAt" | "status" | "archived" | "highlights"> & {
  status?: LinkItem["status"];
};

type LibraryContextValue = {
  links: LinkItem[];
  trashed: LinkItem[];
  collections: Collection[];
  /** Every tag in use, for suggestions and the palette. */
  tags: string[];
  inbox: Collection | undefined;
  addLink: (input: NewLinkInput) => Promise<LinkItem>;
  addNote: (text: string, collectionId: string) => Promise<LinkItem>;
  addImage: (file: File, collectionId: string, caption?: string) => Promise<LinkItem>;
  /** A note's text is its content; the title follows its first line. */
  setNoteText: (id: string, text: string) => void;
  setLinkSize: (id: string, size: CardSize) => void;
  /** `ids` in their new manual order — the drag-and-drop mosaic's only write. */
  reorderLinks: (ids: string[]) => void;
  reorderCollections: (ids: string[]) => void;
  /** `announce` shows a "Moved to …" toast whose Undo puts each link back where it was. */
  moveLinks: (ids: string[], collectionId: string, announce?: boolean) => void;
  tagLinks: (ids: string[], tag: string) => void;
  archiveLinks: (ids: string[]) => void;
  deleteLinks: (ids: string[]) => void;
  restoreLinks: (ids: string[]) => void;
  purgeLinks: (ids: string[]) => void;
  setFavorite: (id: string, favorite: boolean) => void;
  setPinned: (id: string, pinned: boolean) => Promise<void>;
  setNote: (id: string, note: string) => void;
  /** They opened it, its page here or the original. Only the first time counts. */
  markOpened: (id: string) => void;
  addCollection: (name: string, color: string, icon?: string) => Promise<Collection>;
  saveSmartCollection: (query: string, name?: string) => Promise<Collection>;
  renameCollection: (id: string, name: string) => void;
  /** Dissolves it: its links go back to Unsorted. `announce` adds a toast whose Undo recreates it. */
  deleteCollection: (id: string, announce?: boolean) => Promise<void>;
  deleteEmptyCollections: () => Promise<number>;
  countForCollection: (collectionId: string) => number;
  addHighlight: (linkId: string, quote: string) => void;
  setAlertThreshold: (linkId: string, threshold: number) => void;
  /** A Pro account opened a link still waiting for its AI step (`aiPending`): run it, then show the result. Once per
   * link per visit. */
  enrichLink: (id: string) => void;
  /** Bulk import from an export file — no crawl, so the whole file lands at once. */
  importLinks: (items: ImportedLink[]) => Promise<actions.ImportLinksResult>;
  /** Onboarding's payoff: files everything unsorted into named collections. */
  groupInbox: (priorities: Priorities) => Promise<actions.GroupedResult[]>;
  logSignal: (action: string, options?: { linkId?: string; collectionId?: string; payload?: unknown }) => void;
  /** Turns sharing on or off; resolves to the share token while shared. */
  setCollectionShared: (id: string, shared: boolean) => Promise<string | undefined>;
  /** What they appear as on shared collections. */
  displayName: string | null;
  setDisplayName: (name: string) => Promise<void>;
  /** Whether their saves may go to Anthropic; null until they answer. */
  aiConsent: boolean | null;
  setAiConsent: (allowed: boolean) => Promise<void>;
  /** From the server; guests are free. */
  plan: Plan;
  /** Whether saves have somewhere to go from here: a Pro account's library, or this browser for a guest and the demo.
   * Without Pro an account's saves stay on its iPhone (docs/adr/0003), and Add opens the Pro dialog. */
  canAdd: boolean;
  /** The Pro dialog: for Pro controls on a free account. A Pro refusal from any action opens it on its own. */
  openPro: () => void;
  /** A viewer's Save from a shared collection: `linkIds` to the inbox, or all of it as a new collection. */
  saveFromShare: (token: string, linkIds?: string[]) => Promise<{ links: LinkItem[]; collection?: Collection }>;

  addLinkOpen: boolean;
  /** A URL opens the link form, other text the note composer, a File the image form. */
  addLinkPrefill: string | File | undefined;
  openAddLink: (prefill?: string | File) => void;
  closeAddLink: () => void;

  paletteOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;

  /** The sidebar as a slide-in drawer below lg; on desktop it's always shown. */
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  /** One-line confirmation at the bottom of the screen; `undo` adds an Undo button for 5 s. */
  showToast: (message: string, undo?: () => void) => void;
  demo: boolean;
  /** Not signed in: the demo library plus up to GUEST_LIMIT saves of their own, kept in this browser. */
  guest: boolean;
  email: string | null;
  openSignUp: () => void;
};

type Toast = { message: string; undo?: () => void; key: number };

const LibraryContext = createContext<LibraryContextValue | null>(null);

/** The biggest image file that reaches the server: Vercel stops a request at 4.5 MB. */
const MAX_IMAGE_BYTES = 4_400_000;

/** Saves a guest can make, to try AnyLink out, before being asked for Pro. */
export const GUEST_LIMIT = 2;
const GUEST_KEY = "anylink:guest";
type GuestLibrary = { links: LinkItem[]; trashed: LinkItem[]; collections: Collection[] };
const isGuestItem = (item: { id: string }) => item.id.startsWith("guest-");

function readGuest(): GuestLibrary | null {
  try {
    return JSON.parse(localStorage.getItem(GUEST_KEY) ?? "null");
  } catch {
    return null;
  }
}

const now = () => new Date().toISOString();

// Demo and guest: nothing reaches the server. Creates build the item locally; every other
// action is a resolved no-op and the optimistic local updates do the work.
const LOCAL_ACTIONS = new Proxy(
  {
    createLink: async (input) => ({ ...input, id: nextId("guest"), createdAt: now(), status: input.status ?? "ready" }),
    createNote: async (text, collectionId = "") => ({
      ...NOTE_IDENTITY,
      id: nextId("guest"),
      url: "",
      title: noteTitle(text.trim()),
      excerpt: text.trim(),
      contentType: "note",
      collectionId,
      tags: [],
      size: "M",
      status: "ready",
      createdAt: now(),
    }),
    createImage: async (image, collectionId = "", caption) => {
      const dataUrl = typeof image === "string" ? image : await readAsDataUrl(image);
      return {
        ...IMAGE_IDENTITY,
        id: nextId("guest"),
        url: dataUrl,
        heroImage: dataUrl,
        title: caption?.trim() || "Image",
        excerpt: "",
        contentType: "image",
        collectionId,
        tags: [],
        size: "M",
        status: "ready",
        createdAt: now(),
      };
    },
    createCollection: async (name, color, icon) => ({ id: nextId("guest"), name, color, icon: icon ?? undefined }),
    createSmartCollection: async (query, name) => ({
      id: nextId("guest"),
      name: name?.trim() || query,
      color: "#7c8cff",
      isSmart: true,
      smartQuery: query,
    }),
    setPinned: async () => ({ ok: true }),
    deleteCollection: async () => ({ trashedIds: [] }),
    deleteEmptyCollections: async () => [],
    importLinks: async () => ({ links: [], skipped: 0 }),
    groupInbox: async () => [],
  } satisfies Partial<typeof actions>,
  { get: (target, key) => target[key as keyof typeof target] ?? (async () => undefined) }
) as unknown as typeof actions;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

let idCounter = 0;
function nextId(prefix: string) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export function LibraryProvider({
  children,
  initialLinks,
  initialTrashed,
  initialCollections,
  demo = false,
  guest = false,
  email = null,
  displayName: initialDisplayName = null,
  aiConsent: initialAiConsent = null,
  plan: serverPlan = "free",
}: {
  children: ReactNode;
  initialLinks: LinkItem[];
  initialTrashed: LinkItem[];
  initialCollections: Collection[];
  displayName?: string | null;
  aiConsent?: boolean | null;
  plan?: Plan;
  /** Landing-page demo: state changes stay local, nothing reaches the server. */
  demo?: boolean;
  guest?: boolean;
  email?: string | null;
}) {
  const t = useT();
  // While Pro is parked, guests and the demo get its layouts too.
  const plan: Plan = PRO_FOR_EVERYONE ? "pro" : serverPlan;
  const canAdd = demo || guest || isPro(plan);
  const [proOpen, setProOpen] = useState(false);
  // Every Pro refusal opens the Pro dialog, whichever call site it came from.
  const api = useMemo(() => proAware(demo || guest ? LOCAL_ACTIONS : actions, () => setProOpen(true)), [demo, guest]);
  const [links, setLinks] = useState<LinkItem[]>(initialLinks);
  const [trashed, setTrashed] = useState<LinkItem[]>(initialTrashed);
  const [collections, setCollections] = useState<Collection[]>(initialCollections);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [aiConsent, setAiConsent] = useState(initialAiConsent);
  const [addLinkOpen, setAddLinkOpen] = useState(false);
  const [addLinkPrefill, setAddLinkPrefill] = useState<string | File | undefined>(undefined);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [signUpOpen, setSignUpOpen] = useState(false);
  const [guestLoaded, setGuestLoaded] = useState(false);
  const guestFull = guest && [...links, ...trashed].filter(isGuestItem).length >= GUEST_LIMIT;

  /** What an add answered, or its Pro refusal thrown, so callers handle it like any other failed save. */
  function orRefuse<T>(result: T) {
    if (isProRefusal(result)) throw new Refusal(t("Saving on the web needs AnyLink Pro."));
    return result as Exclude<T, typeof PRO_REQUIRED>;
  }

  // A guest's own saves live in localStorage, on top of the demo library from the server.
  useEffect(() => {
    if (!guest) return;
    const saved = readGuest();
    if (saved) {
      // localStorage only exists after hydration, so this can't be initial state. Replaces
      // rather than appends: Strict Mode runs it twice.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLinks((prev) => [...saved.links, ...prev.filter((l) => !isGuestItem(l))]);
      setTrashed((prev) => [...saved.trashed, ...prev.filter((l) => !isGuestItem(l))]);
      setCollections((prev) => [...prev.filter((c) => !isGuestItem(c)), ...saved.collections]);
    }
    setGuestLoaded(true);
  }, [guest]);

  useEffect(() => {
    if (!guest || !guestLoaded) return;
    const saved: GuestLibrary = {
      links: links.filter(isGuestItem),
      trashed: trashed.filter(isGuestItem),
      collections: collections.filter(isGuestItem),
    };
    try {
      localStorage.setItem(GUEST_KEY, JSON.stringify(saved));
    } catch {
      // ponytail: a big photo can overflow localStorage's ~5 MB; it stays for this visit only.
    }
  }, [guest, guestLoaded, links, trashed, collections]);

  // First load after signing in: what they saved as a guest moves into the account.
  // Demo collections don't exist there, so their items land in Unsorted.
  // Without Pro the account can't take them, so they wait in this browser until it can.
  useEffect(() => {
    if (guest || demo || !canAdd) return;
    const raw = localStorage.getItem(GUEST_KEY);
    const saved = readGuest();
    // Removed up front so a second mount (Strict Mode) can't import it twice.
    localStorage.removeItem(GUEST_KEY);
    if (!saved || saved.links.length === 0) return;
    const inboxId = initialCollections.find((c) => c.isInbox)?.id ?? "";
    (async () => {
      const ids = new Map<string, string>();
      const created: Collection[] = [];
      for (const c of saved.collections) {
        const made = orRefuse(
          c.isSmart
            ? await actions.createSmartCollection(c.smartQuery ?? "", c.name)
            : await actions.createCollection(c.name, c.color, c.icon)
        );
        ids.set(c.id, made.id);
        created.push(made);
      }
      const added: LinkItem[] = [];
      for (const l of saved.links) {
        const collectionId = ids.get(l.collectionId) ?? inboxId;
        added.push(
          orRefuse(
            l.contentType === "note"
              ? await actions.createNote(l.excerpt, collectionId)
              : l.contentType === "image"
                ? await actions.createImage(await (await fetch(l.url)).blob(), collectionId, l.title)
                : await actions.createLink({ ...l, collectionId })
          )
        );
      }
      setCollections((prev) => [...prev, ...created]);
      setLinks((prev) => [...added, ...prev]);
      setToast({ message: t("Moved {count} link into your library|Moved {count} links into your library", { count: added.length }), key: Date.now() });
    })().catch(() => {
      if (raw) localStorage.setItem(GUEST_KEY, raw);
      setToast({ message: t("Couldn't move your saved items in. Reload to retry."), key: Date.now() });
    });
    // Once, on mount: initialCollections is the server's answer for this session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const hide = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(hide);
  }, [toast]);

  // Undo runs seconds later; it must act on the library as it is then, not as it was.
  const latest = useRef<LibraryContextValue>(null!);
  const pinPending = useRef(false);
  const enriched = useRef(new Set<string>());

  const value = useMemo<LibraryContextValue>(
    () => ({
      links,
      trashed,
      collections,
      tags: Array.from(new Set(links.flatMap((l) => l.tags))).sort((a, b) => a.localeCompare(b)),
      inbox: collections.find((c) => c.isInbox),
      addLink: async (input) => {
        if (guestFull) throw guestLimitHit();
        const link = orRefuse(await api.createLink(input));
        setLinks((prev) => [link, ...prev]);
        return link;
      },
      addNote: async (text, collectionId) => {
        if (guestFull) throw guestLimitHit();
        const note = orRefuse(await api.createNote(text, collectionId));
        setLinks((prev) => [note, ...prev]);
        return note;
      },
      addImage: async (file, collectionId, caption) => {
        if (guestFull) throw guestLimitHit();
        if (file.size > MAX_IMAGE_BYTES) throw new Refusal(t("That image is too large ({max} MB max).", { max: 4 }));
        const image = orRefuse(await api.createImage(file, collectionId, caption));
        setLinks((prev) => [image, ...prev]);
        return image;
      },
      setNoteText: (id, text) => {
        if (!text.trim()) return;
        const title = noteTitle(text.trim());
        setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, title, excerpt: text.trim() } : l)));
        api.setNoteText(id, text).catch((err) => setToast({ message: refusalText(err) ?? t("Couldn't save the note."), key: Date.now() }));
      },
      setLinkSize: (id, size) => {
        setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, size } : l)));
        api.setLinkSize(id, size).catch(console.error);
      },
      reorderLinks: (ids) => {
        const positions = new Map(ids.map((id, i) => [id, i]));
        setLinks((prev) =>
          prev.map((l) => (positions.has(l.id) ? { ...l, position: positions.get(l.id) } : l))
        );
        api.reorderLinks(ids).catch(console.error);
      },
      moveLinks: (ids, collectionId, announce = false) => {
        const idSet = new Set(ids);
        if (announce) {
          const from = new Map<string, string[]>();
          for (const l of links) {
            if (!idSet.has(l.id) || l.collectionId === collectionId) continue;
            from.set(l.collectionId, [...(from.get(l.collectionId) ?? []), l.id]);
          }
          const name = collections.find((c) => c.id === collectionId)?.name ?? t("collection");
          setToast({
            message: ids.length > 1
              ? t("{count} link moved to {name}|{count} links moved to {name}", { count: ids.length, name })
              : t("Moved to {name}", { name }),
            undo: () => from.forEach((back, prevId) => latest.current.moveLinks(back, prevId)),
            key: Date.now(),
          });
        }
        setLinks((prev) => prev.map((l) => (idSet.has(l.id) ? { ...l, collectionId } : l)));
        api.moveLinks(ids, collectionId).catch(console.error);
        // Every move is calibration data, wherever in the app it came from — which is
        // why it's logged here rather than at each call site.
        api.logSignal("move", { linkIds: ids, collectionId }).catch(console.error);
      },
      tagLinks: (ids, tag) => {
        const idSet = new Set(ids);
        setLinks((prev) =>
          prev.map((l) =>
            idSet.has(l.id) && !l.tags.includes(tag) ? { ...l, tags: [...l.tags, tag] } : l
          )
        );
        api.tagLinks(ids, tag).catch(console.error);
      },
      archiveLinks: (ids) => {
        const idSet = new Set(ids);
        setLinks((prev) => prev.map((l) => (idSet.has(l.id) ? { ...l, archived: true, pinned: false } : l)));
        api.archiveLinks(ids).catch(console.error);
      },
      deleteLinks: (ids) => {
        const idSet = new Set(ids);
        const moving = links.filter((l) => idSet.has(l.id)).map((l) => ({ ...l, deleted: true, pinned: false }));
        setLinks((prev) => prev.filter((l) => !idSet.has(l.id)));
        setTrashed((prev) => [...moving, ...prev]);
        api.deleteLinks(ids).catch(console.error);
        // Every delete path (tile menu, hover trash, bulk bar) gets the same way back.
        setToast({
          message: ids.length > 1 ? t("{count} link moved to Trash|{count} links moved to Trash", { count: ids.length }) : t("Moved to Trash"),
          undo: () => latest.current.restoreLinks(ids),
          key: Date.now(),
        });
      },
      restoreLinks: (ids) => {
        const idSet = new Set(ids);
        const moving = trashed.filter((l) => idSet.has(l.id)).map((l) => ({ ...l, deleted: false }));
        setTrashed((prev) => prev.filter((l) => !idSet.has(l.id)));
        setLinks((prev) =>
          [...moving, ...prev].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
        api.restoreLinks(ids).catch(console.error);
      },
      purgeLinks: (ids) => {
        const idSet = new Set(ids);
        setTrashed((prev) => prev.filter((l) => !idSet.has(l.id)));
        api.purgeLinks(ids).catch(console.error);
      },
      setPinned: async (id, pinned) => {
        if (pinPending.current) return;
        const link = links.find((l) => l.id === id && !l.archived);
        if (!link) return;
        const limitMessage = t("You can pin up to 2 links. Unpin one first.");
        if (pinned && !link.pinned && links.filter((l) => l.pinned && !l.archived).length >= 2) {
          setToast({ message: limitMessage, key: Date.now() });
          return;
        }
        pinPending.current = true;
        try {
          const result = await api.setPinned(id, pinned);
          if (result?.ok === false) {
            setToast({ message: limitMessage, key: Date.now() });
            return;
          }
          setLinks((prev) => prev.map((l) => l.id === id && !l.archived ? { ...l, pinned } : l));
          setToast({ message: pinned ? t("Pinned to top") : t("Unpinned"), key: Date.now() });
        } catch (err) {
          setToast({ message: refusalText(err) ?? t("Couldn't update the pin. Try again."), key: Date.now() });
        } finally {
          pinPending.current = false;
        }
      },
      setFavorite: (id, favorite) => {
        setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, favorite } : l)));
        api.setFavorite(id, favorite).catch(console.error);
      },
      setNote: (id, note) => {
        setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, note: note.trim() || undefined } : l)));
        api.setNote(id, note).catch(console.error);
      },
      markOpened: (id) => {
        if (links.find((l) => l.id === id)?.openedAt) return;
        setLinks((prev) => prev.map((l) => (l.id === id && !l.openedAt ? { ...l, openedAt: now() } : l)));
        api.markOpened(id).catch(console.error);
      },
      addCollection: async (name, color, icon) => {
        const collection = orRefuse(await api.createCollection(name, color, icon));
        setCollections((prev) => [...prev, collection]);
        return collection;
      },
      saveSmartCollection: async (query, name) => {
        const collection = orRefuse(await api.createSmartCollection(query, name));
        setCollections((prev) => [...prev, collection]);
        return collection;
      },
      // `ids` is one sidebar group (folders or filters); the rest keep their slots.
      reorderCollections: (ids) => {
        setCollections((prev) => {
          const byId = new Map(prev.map((c) => [c.id, c]));
          const queue = [...ids];
          return prev.map((c) => (ids.includes(c.id) ? byId.get(queue.shift()!)! : c));
        });
        api.reorderCollections(ids).catch(console.error);
      },
      renameCollection: (id, name) => {
        setCollections((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
        api.renameCollection(id, name).catch(console.error);
      },
      deleteCollection: async (id, announce = false) => {
        const collection = collections.find((c) => c.id === id);
        const inboxId = collections.find((c) => c.isInbox && !c.isSmart)?.id;
        if (!collection || !inboxId) return;
        await api.deleteCollection(id);
        const memberIds = links.filter((l) => l.collectionId === id).map((l) => l.id);
        const toInbox = (l: LinkItem) => (l.collectionId === id ? { ...l, collectionId: inboxId } : l);
        setLinks((prev) => prev.map(toInbox));
        setTrashed((prev) => prev.map(toInbox));
        setCollections((prev) => prev.filter((c) => c.id !== id));
        if (!announce) return;
        // ponytail: Undo recreates it with a new id at the end of the sidebar (same as iOS);
        // a soft-deleted collection row would keep its id and slot.
        setToast({
          message: collection.isSmart
            ? t("“{name}” deleted", { name: collection.name })
            : t("{name} dissolved — {count} link back in Unsorted|{name} dissolved — {count} links back in Unsorted", {
                name: collection.name,
                count: memberIds.length,
              }),
          // Recreating it is an add, so without Pro there's no Undo to offer.
          undo: canAdd ? async () => {
            const lib = latest.current;
            if (collection.isSmart) {
              await lib.saveSmartCollection(collection.smartQuery ?? "", collection.name);
              return;
            }
            const recreated = await lib.addCollection(collection.name, collection.color, collection.icon);
            if (memberIds.length) lib.moveLinks(memberIds, recreated.id);
          } : undefined,
          key: Date.now(),
        });
      },
      deleteEmptyCollections: async () => {
        const deletedIds = await api.deleteEmptyCollections();
        const idSet = new Set(deletedIds);
        setCollections((prev) => prev.filter((c) => !idSet.has(c.id)));
        return deletedIds.length;
      },
      countForCollection: (collectionId) => {
        if (collectionId === ALL_COLLECTION_ID) return links.filter((l) => !l.archived).length;
        // A custom filter holds no links of its own — its count is whatever its query matches.
        const collection = collections.find((c) => c.id === collectionId);
        if (collection?.isSmart) return searchLinks(links, collection.smartQuery ?? "").length;
        return links.filter((l) => l.collectionId === collectionId && !l.archived).length;
      },
      addHighlight: (linkId, quote) => {
        setLinks((prev) =>
          prev.map((l) =>
            l.id === linkId
              ? { ...l, highlights: [...(l.highlights ?? []), { id: nextId("h"), quote }] }
              : l
          )
        );
        api.addHighlight(linkId, quote).catch(console.error);
      },
      setAlertThreshold: (linkId, threshold) => {
        const before = links.find((l) => l.id === linkId)?.product?.alertThreshold;
        let currency = "$";
        setLinks((prev) =>
          prev.map((l) => {
            if (l.id !== linkId || !l.product) return l;
            currency = l.product.currency;
            return { ...l, product: { ...l.product, alertThreshold: threshold } };
          })
        );
        api
          .setAlertThreshold(linkId, threshold, currency)
          .then((result) => {
            if (!isProRefusal(result)) return;
            setLinks((prev) =>
              prev.map((l) => (l.id === linkId && l.product ? { ...l, product: { ...l.product, alertThreshold: before } } : l))
            );
          })
          .catch(console.error);
      },
      enrichLink: (id) => {
        if (demo || guest || !isPro(plan) || !aiConsent || enriched.current.has(id)) return;
        enriched.current.add(id);
        // Not through `api`: a refusal here means the plan changed, which isn't worth a dialog over a link opening.
        startTransition(async () => {
          const link = await actions.enrichLink(id).catch(() => null);
          if (link && !isProRefusal(link)) setLinks((prev) => prev.map((l) => (l.id === id ? link : l)));
        });
      },
      importLinks: async (items) => {
        const result = orRefuse(await api.importLinks(items));
        setLinks((prev) => [...result.links, ...prev]);
        return result;
      },
      groupInbox: async (priorities) => {
        const results = orRefuse(await api.groupInbox(priorities));
        const moves = new Map(
          results.flatMap((r) => r.linkIds.map((id) => [id, r.collection.id] as const))
        );
        setCollections((prev) => [...prev, ...results.map((r) => r.collection)]);
        setLinks((prev) =>
          prev.map((l) => (moves.has(l.id) ? { ...l, collectionId: moves.get(l.id)! } : l))
        );
        return results;
      },
      logSignal: (action, options) => {
        api.logSignal(action, options).catch(console.error);
      },
      setCollectionShared: async (id, shared) => {
        const result = await api.setCollectionShared(id, shared);
        if ("reason" in result) return collections.find((c) => c.id === id)?.shareToken;
        const { shareToken } = result;
        setCollections((prev) => prev.map((c) => (c.id === id ? { ...c, shareToken: shareToken ?? undefined } : c)));
        return shareToken ?? undefined;
      },
      displayName,
      setDisplayName: async (name) => {
        setDisplayName(await api.setDisplayName(name));
      },
      aiConsent,
      setAiConsent: async (allowed) => {
        setAiConsent(await actions.setAiConsent(allowed));
        // Links opened before they said yes get their turn.
        enriched.current.clear();
      },
      plan,
      canAdd,
      openPro: () => setProOpen(true),
      saveFromShare: async (token, linkIds) => {
        const result = orRefuse(await api.saveFromShare(token, linkIds));
        if (result.collection) setCollections((prev) => [...prev, result.collection!]);
        setLinks((prev) => [...result.links, ...prev]);
        return result;
      },
      addLinkOpen,
      addLinkPrefill,
      openAddLink: (prefill) => {
        if (!canAdd || guestFull) {
          setProOpen(true);
          return;
        }
        setAddLinkPrefill(prefill);
        setAddLinkOpen(true);
      },
      closeAddLink: () => {
        setAddLinkOpen(false);
        setAddLinkPrefill(undefined);
      },
      paletteOpen,
      openPalette: () => setPaletteOpen(true),
      closePalette: () => setPaletteOpen(false),
      menuOpen,
      setMenuOpen,
      showToast: (message, undo) => setToast({ message, undo, key: Date.now() }),
      demo,
      guest,
      email,
      openSignUp: () => setSignUpOpen(true),
    }),
    // guestFull is derived from links/trashed, canAdd from plan; guestLimitHit only sets state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [links, trashed, collections, addLinkOpen, addLinkPrefill, paletteOpen, menuOpen, api, demo, guest, email, displayName, aiConsent, plan, t]
  );
  function guestLimitHit() {
    setProOpen(true);
    return new Refusal(PRO_FOR_EVERYONE ? t("Create a free account to save more.") : t("Saving on the web needs AnyLink Pro."));
  }

  useEffect(() => {
    latest.current = value;
  }, [value]);

  return (
    <LibraryContext.Provider value={value}>
      {children}
      {signUpOpen && <AuthDialog onClose={() => setSignUpOpen(false)} />}
      {/* While Pro is parked every account has it, so a Pro gate only means there's no account yet. */}
      {proOpen &&
        (PRO_FOR_EVERYONE ? (
          <AuthDialog onClose={() => setProOpen(false)} />
        ) : (
          <ProDialog
            onClose={() => setProOpen(false)}
            onSignIn={
              guest
                ? () => {
                    setProOpen(false);
                    setSignUpOpen(true);
                  }
                : undefined
            }
          />
        ))}
      {toast && (
        <div
          key={toast.key}
          role="status"
          className={`fixed inset-x-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[60] mx-auto flex max-w-sm items-center gap-3 rounded-full bg-ink py-2 pl-5 ${toast.undo ? "pr-2" : "pr-5"} text-body text-on-ink shadow-[var(--shadow-popover)] lg:bottom-6`}
        >
          <span className="line-clamp-3 min-w-0 flex-1 break-words">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo!();
                setToast(null);
              }}
              className="h-9 flex-none rounded-full px-4 font-semibold text-signal"
            >
              {t("Undo")}
            </button>
          )}
        </div>
      )}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used within LibraryProvider");
  return ctx;
}
