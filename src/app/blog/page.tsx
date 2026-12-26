import type { Metadata } from "next";
import { PostList } from "@/components/post-list";
import { alternates, POSTS } from "@/content/blog";
import { localePath } from "@/i18n/locales";
import { getLocale, getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: `${t("Blog")} — AnyLink`,
    description: t("Guides to saving links, finding them again and moving them between apps."),
    alternates: { canonical: localePath(await getLocale(), "/blog"), languages: alternates("/blog") },
  };
}

export default async function BlogPage() {
  const t = await getT();
  return (
    <main className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-hero text-[40px] leading-tight">{t("Blog")}</h1>
        <p className="text-body text-ink/75">
          {t("Guides to saving links, finding them again and moving them between apps.")}
        </p>
      </div>
      <PostList posts={POSTS} />
    </main>
  );
}
