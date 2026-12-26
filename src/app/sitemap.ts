import type { MetadataRoute } from "next";
import { alternates, POSTS, SITE } from "@/content/blog";
import { LOCALES, localePath } from "@/i18n/locales";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    { path: "/blog", lastModified: POSTS.map((p) => p.updated).sort().at(-1) },
    ...POSTS.map((p) => ({ path: `/blog/${p.slug}`, lastModified: p.updated })),
  ];
  return [
    { url: SITE },
    ...pages.flatMap(({ path, lastModified }) =>
      LOCALES.map((l) => ({ url: SITE + localePath(l, path), lastModified, alternates: { languages: alternates(path) } })),
    ),
    { url: `${SITE}/privacy-policy` },
  ];
}
