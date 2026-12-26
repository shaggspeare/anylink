import type { MetadataRoute } from "next";
import { POSTS, SITE } from "@/content/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE },
    { url: `${SITE}/blog`, lastModified: POSTS.map((p) => p.updated).sort().at(-1) },
    ...POSTS.map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: p.updated })),
    { url: `${SITE}/privacy-policy` },
  ];
}
