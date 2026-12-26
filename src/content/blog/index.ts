import type { ComponentType } from "react";
import BestAppToSaveLinksOnIphone from "./best-app-to-save-links-on-iphone";
import FindAllLinksInWhatsappChat from "./find-all-links-in-whatsapp-chat";
import OrganizeTelegramSavedMessages from "./organize-telegram-saved-messages";

/** One article. Its text is the component in `./<slug>.tsx`; everything lists, metadata and the sitemap need is here. */
export type Post = {
  slug: string;
  /** The page's heading. `metaTitle` is the shorter one for search results. */
  title: string;
  metaTitle: string;
  description: string;
  published: string;
  updated: string;
  minutes: number;
  /** Slugs under "Keep reading". */
  related: string[];
  Body: ComponentType;
};

/** Newest first. English only until the drafts are approved: docs/research/tuckii-seo.md § Before this ships. */
export const POSTS: Post[] = [
  {
    slug: "organize-telegram-saved-messages",
    title: "How to organize Telegram Saved Messages, and get your links out",
    metaTitle: "Organize Telegram Saved Messages & Export Your Links",
    description:
      "Sort Telegram Saved Messages with chats, tags and the links tab, then export every link you saved with Telegram Desktop. Steps, limits and the 24-hour wait.",
    published: "2026-12-26",
    updated: "2026-12-26",
    minutes: 4,
    related: ["find-all-links-in-whatsapp-chat", "best-app-to-save-links-on-iphone"],
    Body: OrganizeTelegramSavedMessages,
  },
  {
    slug: "find-all-links-in-whatsapp-chat",
    title: "How to find every link in a WhatsApp chat, and save them all",
    metaTitle: "Find All Links in a WhatsApp Chat (and Export Them)",
    description:
      "See every link shared in a WhatsApp chat on iPhone, search links across all chats, and export a chat to pull the links out. Plus why Export Chat can be blocked.",
    published: "2026-12-26",
    updated: "2026-12-26",
    minutes: 3,
    related: ["organize-telegram-saved-messages", "best-app-to-save-links-on-iphone"],
    Body: FindAllLinksInWhatsappChat,
  },
  {
    slug: "best-app-to-save-links-on-iphone",
    title: "The best app to save links on iPhone: 7 options compared",
    metaTitle: "Best App to Save Links on iPhone (2026): 7 Compared",
    description:
      "Raindrop.io, GoodLinks, Instapaper, Plinky, Later, Tuckii and AnyLink compared: which need an account, what's free, what they cost and who each one suits.",
    published: "2026-12-26",
    updated: "2026-12-26",
    minutes: 4,
    related: ["organize-telegram-saved-messages", "find-all-links-in-whatsapp-chat"],
    Body: BestAppToSaveLinksOnIphone,
  },
];

export const findPost = (slug: string) => POSTS.find((p) => p.slug === slug);

export const SITE = "https://www.anylink.space";
