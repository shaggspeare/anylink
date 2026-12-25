import Link from "next/link";
import { redirect } from "next/navigation";
import { AmbientOrbs } from "@/components/ambient-orbs";
import { AuthPanel } from "@/components/auth-panel";
import { currentUser } from "@/lib/db/current-user";
import { PRO_FOR_EVERYONE } from "@/lib/plan";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Sign in — AnyLink") };
}

export default async function LoginPage(props: PageProps<"/login">) {
  if (await currentUser()) redirect("/app");
  const { error } = await props.searchParams;
  const t = await getT();
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas p-6">
      <AmbientOrbs variant="library" />
      <div className="glass-55 relative flex w-full max-w-md justify-center rounded-[28px] p-8">
        <AuthPanel
          subtitle={
            error
              ? t("That link didn't work — links only open in the browser that asked for them, and only once. If you just confirmed your email, sign in with your password; otherwise ask for a new link.")
              : PRO_FOR_EVERYONE
                ? undefined
                : t("Have Pro? Sign in to see the same library here and on your iPhone.")
          }
        />
      </div>
      <Link href="/privacy-policy" className="relative mt-4 text-meta text-ink/55 hover:text-ink hover:underline">
        {t("Privacy Policy")}
      </Link>
    </div>
  );
}
