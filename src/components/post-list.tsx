import Link from "next/link";
import { getArticle, type Post } from "@/content/blog";
import { localePath } from "@/i18n/locales";
import { getLocale, getT } from "@/i18n/server";

/** Articles as cards: the blog's index, and "Keep reading" under each article. */
export async function PostList({ posts }: { posts: Post[] }) {
  const t = await getT();
  const locale = await getLocale();
  const items = await Promise.all(posts.map(async (p) => ({ ...p, ...(await getArticle(locale, p.slug)) })));
  return (
    <ul className="flex flex-col gap-4">
      {items.map((p) => (
        <li key={p.slug}>
          <Link href={localePath(locale, `/blog/${p.slug}`)} className="glass-55 flex flex-col gap-2 rounded-[22px] p-6">
            <span className="text-[20px] font-semibold leading-snug tracking-[-0.02em] text-ink">{p.title}</span>
            <span className="text-body leading-[1.6] text-ink/75">{p.description}</span>
            <span className="text-meta text-ink/55">{t("{count} min read", { count: p.minutes })}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
