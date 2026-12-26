import Link from "next/link";
import "./blog.css";
import { AmbientOrbs } from "@/components/ambient-orbs";
import { Logo } from "@/components/logo";
import { localePath } from "@/i18n/locales";
import { getLocale, getT } from "@/i18n/server";

export default async function BlogLayout({ children }: LayoutProps<"/blog">) {
  const t = await getT();
  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas">
      <AmbientOrbs variant="library" />
      <div className="relative mx-auto flex max-w-[760px] flex-col gap-12 px-5 pb-20 pt-[max(32px,env(safe-area-inset-top))]">
        <header className="flex items-center justify-between">
          {/* A full load: the rest of the site is in the visitor's own language, and the root layout only picks it then. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="flex items-center gap-2" aria-label={t("AnyLink home")}>
            <Logo className="h-9 w-9" />
            <span className="text-wordmark">AnyLink</span>
          </a>
          <Link href={localePath(await getLocale(), "/blog")} className="text-body font-semibold text-ink">
            {t("Blog")}
          </Link>
        </header>
        {children}
        <footer className="flex items-center justify-between text-meta text-ink/55">
          <span>© {new Date().getFullYear()} AnyLink</span>
          <Link href="/privacy-policy">{t("Privacy Policy")}</Link>
        </footer>
      </div>
    </div>
  );
}
