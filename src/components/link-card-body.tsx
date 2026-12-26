"use client";

import { useLibrary } from "@/lib/store";
import { useT } from "@/i18n/client";
import type { LinkItem } from "@/lib/types";
import { HeroArt } from "./card";

/** One link on its own, big enough to decide about: Sort Unsorted and Five saves. */
export function LinkCardBody({ link }: { link: LinkItem }) {
  const { markOpened } = useLibrary();
  const t = useT();
  return (
    <>
      <div className="relative h-[176px] overflow-hidden rounded-[19px] max-sm:h-[124px]">
        <HeroArt link={link} sizes="520px" />
      </div>
      <div className="flex flex-col gap-1.5 px-2 pb-3 pt-3">
        <span className="truncate text-meta text-ink/50">
          {[link.domain, link.readingTimeMinutes && t("{count} min read", { count: link.readingTimeMinutes })]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <a
          href={link.url || `/links/${link.id}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => markOpened(link.id)}
          className="line-clamp-3 text-[19px] font-semibold leading-tight tracking-[-0.72px] text-ink hover:underline"
        >
          {link.title}
        </a>
        {link.excerpt && <p className="line-clamp-3 text-body text-ink/60">{link.excerpt}</p>}
        {link.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {link.tags.slice(0, 4).map((tag) => (
              <span key={tag} className="rounded-full bg-ink/6 px-2.5 py-1 text-[12px] text-ink/75">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
