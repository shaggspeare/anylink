import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostList } from "@/components/post-list";
import { alternates, findPost, getArticle, POSTS, SITE } from "@/content/blog";
import { localePath } from "@/i18n/locales";
import { getLocale, getT } from "@/i18n/server";
import { APP_STORE_URL } from "@/lib/pro";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = findPost((await params).slug);
  if (!post) return {};
  const locale = await getLocale();
  const { metaTitle: title, description } = await getArticle(locale, post.slug);
  const { published, updated } = post;
  const path = `/blog/${post.slug}`;
  const url = localePath(locale, path);
  return {
    title,
    description,
    alternates: { canonical: url, languages: alternates(path) },
    openGraph: { type: "article", siteName: "AnyLink", title, description, url, publishedTime: published, modifiedTime: updated },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = findPost((await params).slug);
  if (!post) notFound();
  const t = await getT();
  const locale = await getLocale();
  const { title, description, default: Body } = await getArticle(locale, post.slug);
  const publisher = { "@type": "Organization", name: "AnyLink", url: SITE, logo: `${SITE}/images/logo.png` };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    datePublished: post.published,
    dateModified: post.updated,
    inLanguage: locale,
    mainEntityOfPage: SITE + localePath(locale, `/blog/${post.slug}`),
    author: publisher,
    publisher,
  };
  return (
    <main className="flex flex-col gap-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-hero text-[40px] leading-[1.08] text-balance">{title}</h1>
          <p className="text-meta text-ink/55">
            <time dateTime={post.updated}>
              {new Date(post.updated).toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" })}
            </time>
            {" · "}
            {t("{count} min read", { count: post.minutes })}
          </p>
        </header>
        <div className="post">
          <Body />
        </div>
      </article>

      <aside className="glass-55 flex flex-col items-start gap-3 rounded-[22px] p-6">
        <p className="text-[20px] font-semibold tracking-[-0.02em] text-ink">{t("Paste anything. We read the rest.")}</p>
        {APP_STORE_URL ? (
          <a className="text-body font-semibold text-ink underline underline-offset-2" href={APP_STORE_URL}>
            {t("Get AnyLink on the App Store")}
          </a>
        ) : (
          <p className="text-body text-ink/75">{t("AnyLink for iPhone is coming to the App Store.")}</p>
        )}
      </aside>

      <section className="flex flex-col gap-4">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">{t("Keep reading")}</h2>
        <PostList posts={POSTS.filter((p) => post.related.includes(p.slug))} />
      </section>
    </main>
  );
}
