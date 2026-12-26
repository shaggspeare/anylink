import type { ComponentType } from "react";
import { LOCALES, localePath, type Locale } from "@/i18n/locales";

/** One article, in every language. Its words live in `./<locale>/<slug>.tsx`. */
export type Post = {
  slug: string;
  published: string;
  updated: string;
  minutes: number;
  /** Slugs under "Keep reading". */
  related: string[];
};

/** What each `./<locale>/<slug>.tsx` exports. */
type Article = {
  /** The page's heading. `metaTitle` is the shorter one for search results. */
  title: string;
  metaTitle: string;
  description: string;
  default: ComponentType;
};

/** Newest first. */
export const POSTS: Post[] = [
  {
    slug: "organize-telegram-saved-messages",
    published: "2026-12-26",
    updated: "2026-12-26",
    minutes: 4,
    related: ["find-all-links-in-whatsapp-chat", "best-app-to-save-links-on-iphone"],
  },
  {
    slug: "find-all-links-in-whatsapp-chat",
    published: "2026-12-26",
    updated: "2026-12-26",
    minutes: 3,
    related: ["organize-telegram-saved-messages", "best-app-to-save-links-on-iphone"],
  },
  {
    slug: "best-app-to-save-links-on-iphone",
    published: "2026-12-26",
    updated: "2026-12-26",
    minutes: 4,
    related: ["organize-telegram-saved-messages", "find-all-links-in-whatsapp-chat"],
  },
];

export const findPost = (slug: string) => POSTS.find((p) => p.slug === slug);

/** Only for a slug from `POSTS`: the import throws on any other. */
export const getArticle = (locale: Locale, slug: string): Promise<Article> => import(`./${locale}/${slug}.tsx`);

export const SITE = "https://www.anylink.space";

/** The same page in every language, for hreflang. English is also what everyone else gets. */
export const alternates = (path: string) => ({
  ...Object.fromEntries(LOCALES.map((l) => [l, SITE + localePath(l, path)])),
  "x-default": SITE + path,
});
