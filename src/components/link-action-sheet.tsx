"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CollectionMarker } from "@/components/collection-marker";
import { Icon } from "@/components/icon";
import { useLibrary } from "@/lib/store";
import type { LinkItem } from "@/lib/types";
import { useT } from "@/i18n/client";
import { copyImage } from "@/lib/copy-image";

const SHEET_ROW = "flex h-12 w-full items-center gap-3 rounded-[14px] px-3.5 text-left text-[15px] font-medium text-ink active:bg-ink/8";
const MENU_ROW = "flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[13px] font-medium text-ink hover:bg-ink/6";
const MENU_W = 240;
// ponytail: estimated, not measured — the longest state (Move list) scrolls inside it.
const MENU_MAX_H = 380;

/** Actions for one link. Phones: an iOS-style sheet from the bottom, where the thumb already
 * is. Desktop right-click (`at`): the same actions as a menu at the pointer.
 * Portalled to <body> — the card's backdrop-filter would otherwise trap `position: fixed`. */
export function LinkActionSheet({
  link,
  onClose,
  at,
}: {
  link: LinkItem;
  onClose: () => void;
  at?: { x: number; y: number };
}) {
  const ROW = at ? MENU_ROW : SHEET_ROW;
  const isNote = link.contentType === "note";
  const { collections, moveLinks, setFavorite, setPinned, deleteLinks, markOpened, showToast } = useLibrary();
  const [moving, setMoving] = useState(false);
  const t = useT();
  const targets = collections.filter((c) => !c.isSmart && c.id !== link.collectionId);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  // A saved image, or any page with a picture (a meme in an X post): the picture is what gets pasted elsewhere.
  const copyableImage = link.contentType === "image" ? link.heroImage ?? link.url : link.heroImage;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };

  return createPortal(
    // React bubbles events out of a portal to the card, so taps here would also open the
    // link or start a tile drag.
    <div
      className={`fixed inset-0 z-[55] flex ${at ? "" : "items-end"}`}
      role="dialog"
      aria-modal
      aria-label={t("Actions for {title}", { title: link.title })}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label={t("Close")}
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
        className={`absolute inset-0 ${at ? "cursor-default" : "bg-ink/30"}`}
      />
      <div
        className={
          at
            ? "absolute flex flex-col overflow-y-auto rounded-[16px] p-1.5"
            : "relative w-full rounded-t-[28px] px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-2"
        }
        style={
          at
            ? {
                left: Math.min(at.x, innerWidth - MENU_W - 8),
                top: Math.max(8, Math.min(at.y, innerHeight - MENU_MAX_H - 8)),
                width: MENU_W,
                maxHeight: MENU_MAX_H,
                background: "var(--paper)",
                boxShadow: "var(--shadow-popover)",
              }
            : { background: "var(--paper)", boxShadow: "var(--shadow-window)", animation: "sheet-in .28s cubic-bezier(.2,.9,.3,1)" }
        }
      >
        {!at && <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-ink/15" />}
        <div className="mb-1 flex items-center gap-2.5 px-3.5 pb-2">
          <span
            className="flex h-6 w-6 flex-none items-center justify-center rounded-[7px] text-[10px] font-bold"
            style={{ color: link.stripe, background: link.tint }}
          >
            {link.initial}
          </span>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold text-ink">{link.title}</div>
            <div className="truncate text-meta text-ink/50">{link.domain || (isNote ? t("Note") : t("Image"))}</div>
          </div>
        </div>

        {moving ? (
          <div className="flex max-h-[50dvh] flex-col overflow-y-auto">
            <button type="button" onClick={() => setMoving(false)} className={`${ROW} text-ink/55`}>
              <Icon name="arrow-left" size={14} /> {t("Move to…")}
            </button>
            {targets.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={run(() => {
                  moveLinks([link.id], c.id, true);
                })}
                className={ROW}
              >
                <CollectionMarker color={c.color} icon={c.icon} size={10} />
                {c.name}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col">
            {!isNote && (
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer noopener"
                onClick={() => {
                  markOpened(link.id);
                  onClose();
                }}
                className={ROW}
              >
                <Icon name="arrow-up-right" size={15} /> {link.contentType === "image" ? t("Open full size") : t("Open original")}
              </a>
            )}
            {canShare && (
              <button
                type="button"
                onClick={run(() =>
                  navigator.share(isNote ? { text: link.excerpt } : { title: link.title, url: link.url }).catch(() => {})
                )}
                className={ROW}
              >
                <Icon name="share" size={15} /> {t("Share…")}
              </button>
            )}
            <button
              type="button"
              onClick={run(() =>
                navigator.clipboard?.writeText(isNote ? link.excerpt : link.url).then(
                  () => showToast(isNote ? t("Text copied") : t("Link copied")),
                  () => showToast(t("Couldn't copy that"))
                )
              )}
              className={ROW}
            >
              <Icon name={isNote ? "note" : "link"} size={15} /> {isNote ? t("Copy text") : t("Copy link")}
            </button>
            {copyableImage && (
              <button
                type="button"
                onClick={run(() =>
                  copyImage(copyableImage).then(
                    () => showToast(t("Image copied. Paste it anywhere.")),
                    () => showToast(t("Couldn't copy the image"))
                  )
                )}
                className={ROW}
              >
                <Icon name="image" size={15} /> {t("Copy image")}
              </button>
            )}
            {targets.length > 0 && (
              <button type="button" onClick={() => setMoving(true)} className={ROW}>
                <Icon name="folder" size={15} /> {t("Move to collection")}
              </button>
            )}
            <button type="button" onClick={run(() => { void setPinned(link.id, !link.pinned); })} className={ROW}>
              <Icon name="pin" size={15} /> {link.pinned ? t("Unpin") : t("Pin to top")}
            </button>
            <button type="button" onClick={run(() => setFavorite(link.id, !link.favorite))} className={ROW}>
              <span className="text-signal"><Icon name="star" size={15} /></span>
              {link.favorite ? t("Remove from favorites") : t("Add to favorites")}
            </button>
            <button type="button" onClick={run(() => deleteLinks([link.id]))} className={`${ROW} text-red-500`}>
              <Icon name="trash" size={15} /> {t("Move to Trash")}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
