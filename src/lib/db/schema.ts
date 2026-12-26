import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  jsonb,
  primaryKey,
  pgEnum,
  index,
  uniqueIndex,
  bigint,
  date,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const contentTypeEnum = pgEnum("content_type", ["article", "video", "product", "note", "image", "recipe"]);
export const linkStatusEnum = pgEnum("link_status", ["crawling", "ready", "failed"]);
export const cardSizeEnum = pgEnum("card_size", ["S", "M", "L"]);
export const crawlJobStatusEnum = pgEnum("crawl_job_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  /** "free" | "pro": what the account may use (src/lib/plan.ts). Accounts from before plans were grandfathered
   * to "pro" (supabase/migrations/20261102000000_grandfather_pro.sql). */
  plan: text("plan").notNull().default("free"),
  /** The App Store product Pro came from (src/lib/billing/apple.ts). Null for grandfathered accounts. */
  planProduct: text("plan_product"),
  /** When Pro ends; null with plan "pro" is lifetime. On a free account, when Pro last ended. */
  planExpiresAt: timestamp("plan_expires_at", { withTimezone: true }),
  /** The App Store purchase (originalTransactionId) Pro comes from; only the signed-in app sets it. */
  planTransaction: text("plan_transaction"),
  /** Apple's last word on each refunded purchase (`planAfter`, src/lib/plan.ts). */
  planRevoked: text("plan_revoked").array().notNull().default(sql`'{}'::text[]`),
  /** Shown on their shared collections. Null = no owner line. */
  displayName: text("display_name"),
  /** Whether their saves may go to Anthropic. Null = not asked yet, which counts as no (`crawlOptions`, current-user.ts). */
  aiConsent: boolean("ai_consent"),
  /** Apple's refresh token from signing in on iPhone. Only for ending that grant when the account goes (`deleteAccount`,
   * actions.ts); useless without our Sign in with Apple key. */
  appleRefreshToken: text("apple_refresh_token"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const collections = pgTable(
  "collections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").notNull(),
    // An emoji shown in place of the colour dot. Null keeps the dot.
    icon: text("icon"),
    isSmart: boolean("is_smart").notNull().default(false),
    smartQuery: text("smart_query"),
    // The inbox links land in when you save without picking a collection. Exactly one
    // per user, created on first library read — a flag rather than a reserved name so
    // renaming it doesn't quietly spawn a second one.
    isInbox: boolean("is_inbox").notNull().default(false),
    // Why these links belong together, in the grouper's own words — shown on the card
    // so an auto-made collection can explain itself. Null for collections a human made.
    reasoning: text("reasoning"),
    // 'user' | 'system'. Text rather than an enum so a third author doesn't need a migration.
    createdBy: text("created_by").notNull().default("user"),
    // Sidebar drag order. Null until the list is first rearranged, and nulls sort last,
    // so a new collection lands at the bottom — where it appears the moment it's made.
    position: integer("position"),
    // Anyone holding it can read the collection (docs/adr/0001). Null = not shared;
    // turning sharing off drops it, so a re-share never revives an old URL.
    shareToken: text("share_token").unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("collections_user_id_idx").on(t.userId)]
).enableRLS();

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
  },
  (t) => [uniqueIndex("tags_user_id_name_idx").on(t.userId, t.name)]
).enableRLS();

export const links = pgTable(
  "links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    canonicalUrl: text("canonical_url"),
    domain: text("domain").notNull(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    articleText: text("article_text").array(),
    heroImage: text("hero_image"),
    favicon: text("favicon"),
    tint: text("tint").notNull(),
    stripe: text("stripe").notNull(),
    initial: text("initial").notNull(),
    contentType: contentTypeEnum("content_type").notNull().default("article"),
    readingTimeMinutes: integer("reading_time_minutes"),
    status: linkStatusEnum("status").notNull().default("ready"),
    size: cardSizeEnum("size").notNull().default("M"),
    // Manual drag-and-drop order. 0 means "never dragged", and sorting falls back to
    // newest-first on ties, so a fresh library already reads in a sensible order.
    position: integer("position").notNull().default(0),
    // Sparse, retailer-specific fields (variants, specs, rating...) that don't earn a
    // normalized table given how much they vary per site — see PLAN.md's product-parsing
    // risk note. Price itself stays relational, in price_snapshots/price_alerts below.
    productData: jsonb("product_data"),
    // What the link's template shows beyond the card: TemplateData in src/lib/types.ts. Null for older links.
    templateData: jsonb("template_data"),
    // Its id in an iOS local library before uploadLibrary moved it here: uploading again matches on it. Null otherwise.
    clientId: text("client_id"),
    // Saved without the AI step (a free crawl, or an upload): enrichLink adds the summary and tags when Pro opens it.
    aiPending: boolean("ai_pending").notNull().default(false),
    // Where the link came in from: 'manual' | 'chrome' | 'safari' | 'telegram' | 'whatsapp' | 'text' | 'readlater'. Text, not an enum,
    // so the next import source is a parser and nothing else.
    source: text("source").notNull().default("manual"),
    // Whatever the export file said about it — bookmark folder path, Telegram message
    // text and date. Free grouping signal, and the only context an unimported link has.
    importMeta: jsonb("import_meta"),
    note: text("note"),
    favorite: boolean("favorite").notNull().default(false),
    pinned: boolean("pinned").notNull().default(false),
    // Last link check: null = never checked, 0 = unreachable, otherwise the HTTP status.
    httpStatus: integer("http_status"),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    // First opened, on either client: "Five saves" offers links without it. Null for links opened before it was kept.
    openedAt: timestamp("opened_at", { withTimezone: true }),
    // Trash. Rows stay put until purged so a mis-click is recoverable.
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("links_user_id_idx").on(t.userId),
    index("links_collection_id_idx").on(t.collectionId),
    index("links_domain_idx").on(t.domain),
    uniqueIndex("links_user_id_client_id_idx").on(t.userId, t.clientId).where(sql`${t.clientId} is not null`),
  ]
).enableRLS();

export const linkTags = pgTable(
  "link_tags",
  {
    linkId: uuid("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.linkId, t.tagId] })]
).enableRLS();

export const highlights = pgTable(
  "highlights",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    linkId: uuid("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    quote: text("quote").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("highlights_link_id_idx").on(t.linkId)]
).enableRLS();

export const priceAlerts = pgTable("price_alerts", {
  id: uuid("id").primaryKey().defaultRandom(),
  linkId: uuid("link_id")
    .notNull()
    .references(() => links.id, { onDelete: "cascade" })
    .unique(),
  thresholdPrice: numeric("threshold_price", { precision: 12, scale: 2 }).notNull(),
  currency: text("currency").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const priceSnapshots = pgTable(
  "price_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    linkId: uuid("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    price: numeric("price", { precision: 12, scale: 2 }).notNull(),
    currency: text("currency").notNull(),
    inStock: boolean("in_stock"),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("price_snapshots_link_id_captured_at_idx").on(t.linkId, t.capturedAt)]
).enableRLS();

/** Every accept/reject/move the user makes on what the grouper decided, plus the
 * onboarding answers. Written and never read in v1 — it's the training set for the
 * calibration phase, so the references are `set null`: the signal outlives the link
 * or collection it was about. */
export const userSignals = pgTable(
  "user_signals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    linkId: uuid("link_id").references(() => links.id, { onDelete: "set null" }),
    collectionId: uuid("collection_id").references(() => collections.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    payload: jsonb("payload"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("user_signals_user_id_idx").on(t.userId)]
).enableRLS();

export const crawlJobs = pgTable("crawl_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  linkId: uuid("link_id").references(() => links.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  status: crawlJobStatusEnum("status").notNull().default("queued"),
  errorMessage: text("error_message"),
  attempts: integer("attempts").notNull().default(0),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

/** One row per App Attest key: an iOS install without an account (docs/adr/0002). No library data, only what checking
 * the key's calls (src/lib/app-attest.ts) and capping them per day needs. */
export const appAttestKeys = pgTable("app_attest_keys", {
  keyId: text("key_id").primaryKey(),
  /** SPKI PEM of the key, from the attestation's leaf certificate. */
  publicKey: text("public_key").notNull(),
  /** The last assertion's counter; the next one must be higher. */
  signCount: bigint("sign_count", { mode: "number" }).notNull().default(0),
  /** "development" | "production", from the attestation's aaguid. */
  environment: text("environment").notNull(),
  /** The UTC day the counts belong to; an older day reads as zero. */
  usageDay: date("usage_day"),
  crawlCount: integer("crawl_count").notNull().default(0),
  checkCount: integer("check_count").notNull().default(0),
  groupCount: integer("group_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

/** Groupings by installs without an account per UTC day, across every key: one device can register many keys, so this
 * is the ceiling on the day's AI spend (src/lib/db/attest-keys.ts). */
export const appAttestDaily = pgTable("app_attest_daily", {
  day: date("day").primaryKey(),
  groups: integer("groups").notNull().default(0),
}).enableRLS();
