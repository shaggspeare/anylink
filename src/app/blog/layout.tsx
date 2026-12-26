import Link from "next/link";
import "./blog.css";
import { AmbientOrbs } from "@/components/ambient-orbs";
import { Logo } from "@/components/logo";
import { getT } from "@/i18n/server";

export default async function BlogLayout({ children }: LayoutProps<"/blog">) {
  const t = await getT();
  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas">
      <AmbientOrbs variant="library" />
      <div className="relative mx-auto flex max-w-[760px] flex-col gap-12 px-5 pb-20 pt-[max(32px,env(safe-area-inset-top))]">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2" aria-label={t("AnyLink home")}>
            <Logo className="h-9 w-9" />
            <span className="text-wordmark">AnyLink</span>
          </Link>
          <Link href="/blog" className="text-body font-semibold text-ink">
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
