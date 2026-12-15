"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { PixelSticker } from "@/components/pixel-sticker";
import { cn } from "@/lib/cn";
import { findGearItem, gearSticker, MATERIAL_INFO, type CardDrop } from "@/lib/gear-cards";
import { markDropsSeen, useGearState } from "@/lib/gear-store";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE, GAME_PANEL } from "../../_ui";
import { KUBIK_CLASSES as styles } from "./kubik-classes";

const MAX_SHOWN = 12;
const CARD_STAGGER_MS = 120;

type NewCardsPopupProps = { groupId: string; studentId: string; drops: CardDrop[] };

/** After a passed lesson the child opens their new gear cards here, once. */
export const NewCardsPopup = ({ groupId, studentId, drops }: NewCardsPopupProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { seenLessonIds } = useGearState(studentId);
  const fresh = drops.filter((drop) => !seenLessonIds.includes(drop.lessonId));
  const freshKey = fresh.map((drop) => drop.lessonId).join(",");

  useEffect(() => {
    if (freshKey && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [freshKey]);

  if (fresh.length === 0) return null;

  const cards = fresh.flatMap((drop) => drop.cards).flatMap((id) => findGearItem(id) ?? []);
  const shown = cards.slice(-MAX_SHOWN);
  const markSeen = () => markDropsSeen(studentId, fresh.map((drop) => drop.lessonId));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-cards-title"
      onClose={markSeen}
      className={cn(GAME_PANEL, "m-auto w-full max-w-2xl p-0 text-ink backdrop:bg-ink/60")}
    >
      <div className="flex flex-col items-center gap-5 p-8 text-center">
        <h2 id="new-cards-title" className="font-display text-3xl font-bold">
          Нові картки для Кубика! 🎁
        </h2>
        <p className="text-lg text-ink-muted">
          {cards.length > shown.length
            ? `Ти отримуєш ${cards.length} карток! Ось останні ${shown.length}.`
            : fresh.length > 1
              ? "За пройдені уроки ти отримуєш:"
              : "За пройдений урок ти отримуєш:"}
        </p>
        <ul className="flex flex-wrap justify-center gap-3">
          {shown.map((item, index) => (
            <li
              key={`${item.id}-${index}`}
              className={cn(
                styles.cardIn,
                "flex w-32 flex-col items-center gap-1 rounded-[20px] border-[3px] border-b-8 p-3",
                MATERIAL_INFO[item.material].isShiny
                  ? "border-gold-600/50 bg-gold-100"
                  : "border-ink/10 bg-surface-card",
              )}
              style={{ animationDelay: `${index * CARD_STAGGER_MS}ms` } as CSSProperties}
            >
              <PixelSticker sticker={gearSticker(item)} className="size-16" />
              <span lang="en" className="font-display text-sm font-bold leading-tight">
                {item.en}
              </span>
              <span className="text-xs text-ink-muted">{item.name}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href={`/play/${groupId}/wardrobe`}
            onClick={markSeen}
            autoFocus
            className={cn(GAME_BUTTON_PRIMARY, "px-8 py-4 text-xl")}
          >
            Вдягнути Кубика
          </Link>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className={cn(GAME_BUTTON_WHITE, "px-8 py-4 text-xl")}
          >
            Пізніше
          </button>
        </div>
      </div>
    </dialog>
  );
};
