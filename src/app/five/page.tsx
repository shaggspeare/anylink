"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLibrary } from "@/lib/store";
import { Sidebar } from "@/components/sidebar";
import { AmbientOrbs } from "@/components/ambient-orbs";
import { LinkCardBody } from "@/components/link-card-body";
import { Icon } from "@/components/icon";
import { pickFive } from "@/lib/organize";
import { FIVE_HIDDEN_KEY, useLocalSetting } from "@/lib/use-local-setting";
import type { LinkItem } from "@/lib/types";
import { useT } from "@/i18n/client";

/** Five saves: a few links nobody has opened yet, one at a time. Open it, archive it, or leave it for later. */
export default function FivePage() {
  const { links, archiveLinks, markOpened } = useLibrary();
  // Picked when you open this: opening one doesn't pull a sixth in.
  const [queue] = useState(() => pickFive(links, Date.now()).map((l) => l.id));
  const [passed, setPassed] = useState<Set<string>>(new Set());
  const [, setHidden] = useLocalSetting<string>(FIVE_HIDDEN_KEY, "");
  const t = useT();

  const byId = new Map(links.map((l) => [l.id, l]));
  const remaining = queue
    .map((id) => byId.get(id))
    .filter((l): l is LinkItem => Boolean(l && !l.archived && !passed.has(l.id)));
  const link = remaining[0];
  const done = queue.length - remaining.length;
  const nextLabel = link?.openedAt ? t("Next") : t("Later");

  const pass = (target: LinkItem) => setPassed((prev) => new Set(prev).add(target.id));

  // Through them all: the library's card rests for a week.
  const finished = !link;
  useEffect(() => {
    if (finished && queue.length) setHidden(String(Date.now()));
    // Once, when it finishes: setHidden is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  // Desktop: O opens, ← archives, → moves on.
  useEffect(() => {
    if (!link) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") archiveLinks([link.id]);
      else if (e.key === "ArrowRight") pass(link);
      else if (e.key.toLowerCase() === "o") {
        window.open(link.url, "_blank", "noopener");
        markOpened(link.id);
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    // overflow-clip, not -hidden: it still clips the orbs but doesn't break the sticky buttons.
    <div className="relative min-h-screen overflow-clip bg-canvas">
      <AmbientOrbs variant="library" />
      <Sidebar />
      <div className="relative lg:pl-[250px]">
        <div className="mx-auto flex max-w-[520px] flex-col gap-4 px-4 pb-10 pt-[max(24px,env(safe-area-inset-top))]">
          <Link href="/app" className="-mb-2 flex items-center gap-1 self-start text-[15px] font-semibold text-ink lg:hidden">
            <Icon name="arrow-left" size={14} /> {t("Library")}
          </Link>
          <header className="flex items-end gap-3">
            <h1 className="text-hero text-[30px]">{t("Five saves")}</h1>
            {link && (
              <span className="pb-1.5 text-meta text-ink/50">
                {t("{current} of {total}", { current: done + 1, total: queue.length })}
              </span>
            )}
          </header>

          {link ? (
            <>
              <div className="h-1 overflow-hidden rounded-full bg-ink/8">
                <div
                  className="h-full rounded-full bg-lime transition-[width] duration-500"
                  style={{ width: `${(done / queue.length) * 100}%` }}
                />
              </div>
              <article key={link.id} className="glass-55 overflow-hidden rounded-[27px] p-2">
                <LinkCardBody link={link} />
              </article>
              {/* Pinned under the thumb on phones, where the card pushes it off-screen. */}
              <div className="flex items-center gap-2.5 pt-2 max-lg:sticky max-lg:bottom-[max(12px,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={() => archiveLinks([link.id])}
                  className="h-[52px] flex-none rounded-full bg-ink px-5 text-body font-semibold text-on-ink"
                >
                  {t("Archive")}
                </button>
                <button
                  type="button"
                  onClick={() => pass(link)}
                  className="h-[52px] flex-none rounded-full border border-rim/90 bg-surface/70 px-5 text-body font-semibold text-ink"
                >
                  {nextLabel}
                </button>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markOpened(link.id)}
                  className="flex h-[52px] min-w-0 flex-1 items-center justify-center rounded-full bg-signal px-5 text-body font-semibold text-on-accent"
                >
                  {t("Open")}
                </a>
              </div>
              <p className="hidden text-center text-meta text-ink/40 lg:block">
                ← {t("Archive")} · → {nextLabel} · O {t("Open")}
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3.5 py-20 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-lime text-on-accent">
                <Icon name="check" size={26} />
              </span>
              <h2 className="text-title">{t("That's all for now")}</h2>
              <p className="max-w-[340px] text-lead text-ink/60">
                {t("Anything you left for later will come round again.")}
              </p>
              <Link
                href="/app"
                className="mt-2 flex h-11 items-center rounded-full bg-ink px-5 text-body font-semibold text-on-ink"
              >
                {t("Back to library")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
