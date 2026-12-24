import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import "./globals.css";
import { LibraryProvider } from "@/lib/store";
import { CommandPalette } from "@/components/command-palette";
import { AddLinkFlow } from "@/components/add-link-flow";
import { GlobalCaptureListener } from "@/components/global-capture-listener";
import { AiConsentDialog } from "@/components/ai-consent-dialog";
import { TourRunner } from "@/components/tour";
import { getLibraryData } from "@/lib/db/queries";
import { currentUser } from "@/lib/db/current-user";
import { DEMO_COLLECTIONS, DEMO_LINKS } from "@/lib/demo-library";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getMessages, getT } from "@/i18n/server";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    // Absolute URLs for share previews (Open Graph, icons) resolve against the production site.
    metadataBase: new URL("https://www.anylink.space"),
    title: "AnyLink",
    description: t("Paste anything. We read the rest."),
    // Added to the home screen, iOS opens it full-screen like an app.
    appleWebApp: { capable: true, title: "AnyLink", statusBarStyle: "default" },
  };
}

// viewport-fit=cover lets the canvas run under the notch and home indicator; fixed
// chrome pads itself with env(safe-area-inset-*).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#eceef0",
};

// Every route reads the session and the live library via the root layout —
// none of it can be statically prerendered at build time.
export const dynamic = "force-dynamic";

// Runs before first paint: light unless the visitor picked dark, or System and the OS is dark.
// The theme-color meta is already parsed by then (it's emitted above this script), so the
// browser chrome gets the canvas colour too.
const THEME_SCRIPT = `try{var t=localStorage.theme;if(t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark");document.querySelector('meta[name="theme-color"]')?.setAttribute("content","#0f1012")}}catch(e){}`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Guests get the demo library, so the app is usable before signing up.
  const user = await currentUser();
  const { links, trashed, collections, displayName, aiConsent, plan } = user
    ? await getLibraryData()
    : { links: DEMO_LINKS, trashed: [], collections: DEMO_COLLECTIONS, displayName: null, aiConsent: null, plan: "free" as const };
  const locale = await getLocale();
  const messages = await getMessages(locale);

  return (
    // The head script adds `dark` before React hydrates.
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={`${instrumentSans.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full antialiased">
        <I18nProvider locale={locale} messages={messages}>
        <LibraryProvider
          initialLinks={links}
          initialTrashed={trashed}
          initialCollections={collections}
          guest={!user}
          email={user?.email ?? null}
          displayName={displayName}
          aiConsent={aiConsent}
          plan={plan}
        >
          {children}
          <AddLinkFlow />
          <CommandPalette />
          <GlobalCaptureListener />
          <TourRunner />
          <AiConsentDialog />
        </LibraryProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
