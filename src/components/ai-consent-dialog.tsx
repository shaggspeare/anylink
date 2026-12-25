"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useLibrary } from "@/lib/store";
import { useT } from "@/i18n/client";

/** Pages that aren't the signed-in app: the question waits. */
const OUTSIDE = /^\/($|login|reset-password|privacy-policy|s\/)/;

/** Asks an account once whether its saves may go to Anthropic. Until it answers, nothing does. Not without Pro, when
 * nothing is saved here. iOS twin: AIConsentSheet. */
export function AiConsentDialog() {
  const { guest, demo, canAdd, aiConsent, setAiConsent, showToast } = useLibrary();
  const [busy, setBusy] = useState(false);
  const pathname = usePathname();
  const t = useT();
  if (guest || demo || !canAdd || aiConsent !== null || OUTSIDE.test(pathname)) return null;

  const answer = async (allowed: boolean) => {
    setBusy(true);
    await setAiConsent(allowed).catch(() => showToast(t("Couldn't save that. Try again.")));
    setBusy(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-consent-title"
      className="fixed inset-0 z-[80] grid items-end sm:place-items-center sm:p-4"
      style={{ background: "rgba(13,14,16,.42)", backdropFilter: "blur(6px)" }}
    >
      <div className="glass-70 flex w-full flex-col gap-4 rounded-t-[28px] p-7 pb-[max(28px,env(safe-area-inset-bottom))] sm:max-w-md sm:rounded-[28px]">
        <h2 id="ai-consent-title" className="text-title text-[22px]">
          {t("Let AI read your saves?")}
        </h2>
        <p className="text-body text-ink">
          {t("AnyLink uses Claude, an AI service from Anthropic, to write summaries, suggest tags and group links into collections.")}
        </p>
        <p className="text-body text-ink/75">
          {t("If you allow it, we send Anthropic the text of pages you save and the images you save. When you group imported links, we also send their titles, sites, folders and chat text, and your answers to our questions. Your notes and account details aren't sent. Anthropic doesn't train its models on this data.")}
        </p>
        <p className="text-meta text-ink/60">
          {t("AnyLink works without it, and you can change this in Settings.")}{" "}
          <a href="/privacy-policy" target="_blank" className="underline underline-offset-2">
            {t("Privacy Policy")}
          </a>
        </p>
        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={() => answer(true)}
          className="h-11 rounded-full bg-ink px-5 text-body font-semibold text-on-ink disabled:opacity-50"
        >
          {t("Allow")}
        </button>
        <button type="button" disabled={busy} onClick={() => answer(false)} className="h-11 text-body font-semibold text-ink/75 disabled:opacity-50">
          {t("Don't allow")}
        </button>
      </div>
    </div>
  );
}
