"use client";

import { Volume2 } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/cn";
import { activeCollection, COLLECTIONS, findLegendary } from "@/lib/legendaries";
import { speakEnglish } from "@/lib/speak";
import { PixelSticker } from "./pixel-sticker";

/** Golden tile for a legendary: used in the album and the profile. */
export const LegendaryTile = ({ legendaryId, owned = true }: { legendaryId: string; owned?: boolean }) => {
  const found = findLegendary(legendaryId);
  if (!found) return null;
  return (
    <div
      className={cn(
        "flex aspect-square flex-col items-center justify-center gap-2 rounded-[22px] border-[3px] border-b-8 p-2 text-center",
        owned ? "legendary-glow border-gold-700 bg-gold-100" : "border-dashed border-gold-600/50 bg-surface-muted",
      )}
    >
      <PixelSticker sticker={found.item} dim={!owned} className="size-16" />
      {owned ? (
        <span className="leading-tight">
          <span lang="en" className="block font-display text-sm font-bold text-ink">
            {found.item.en}
          </span>
          <span className="block text-xs text-ink-muted">{found.item.name}</span>
        </span>
      ) : (
        <>
          <span className="font-display text-sm font-bold text-ink-muted">???</span>
          <span className="sr-only">Ще не знайдено</span>
        </>
      )}
    </div>
  );
};

type LegendaryRevealProps = { legendaryId: string; reason: string; speakOnShow?: boolean };

/** The big golden moment: shown when a child gets a legendary. Quiet by default; 🔊 reads the name. */
export const LegendaryReveal = ({ legendaryId, reason, speakOnShow = false }: LegendaryRevealProps) => {
  const found = findLegendary(legendaryId);
  const line = found ? `Legendary! ${found.item.en}!` : "";

  useEffect(() => {
    if (!speakOnShow || !line) return;
    const timer = window.setTimeout(() => speakEnglish(line), 2600);
    return () => window.clearTimeout(timer);
  }, [line, speakOnShow]);

  if (!found) return null;

  return (
    <div className="legendary-glow flex flex-col items-center gap-3 rounded-[32px] border-[3px] border-b-8 border-gold-700 bg-gold-100 px-10 py-6 text-center">
      <p className="rounded-full bg-gold-700 px-4 py-1 font-display text-lg font-bold tracking-wide text-white">
        ✨ LEGENDARY ✨
      </p>
      <PixelSticker sticker={found.item} className="mt-8 size-36 animate-[bounce_1s_ease-in-out_2]" />
      <div className="flex items-center gap-3">
        <p lang="en" className="font-display text-3xl font-bold text-ink">
          {found.item.en}
        </p>
        <button
          type="button"
          onClick={() => speakEnglish(line)}
          aria-label="Послухати ще раз"
          className="flex size-11 shrink-0 items-center justify-center rounded-[12px] border-2 border-b-4 border-sky-700/30 bg-sky-100 text-sky-700 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5"
        >
          <Volume2 aria-hidden="true" className="size-6" strokeWidth={2.25} />
        </button>
      </div>
      <p className="text-lg text-ink">
        {found.item.name} · з колекції «{found.collection.name}»
      </p>
      <p className="max-w-md text-base font-bold text-gold-800">{reason}</p>
    </div>
  );
};

const untilFormatter = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "long" });

/** The limited collection: what it is, until when, how to get one, and all its legendaries. */
export const LegendaryCollectionSection = ({ ownedIds, headingId }: { ownedIds: Set<string>; headingId: string }) => {
  const season = activeCollection() ?? COLLECTIONS[COLLECTIONS.length - 1];
  if (!season) return null;
  const owned = season.items.filter((item) => ownedIds.has(item.id)).length;

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="flex flex-wrap items-baseline gap-x-3 font-display text-2xl font-bold text-ink">
        ✨ Легендарки: {season.name}
        <span className="text-base text-ink-muted tabular-nums">
          {owned} / {season.items.length}
        </span>
      </h3>
      <p className="mt-1 text-sm font-bold text-gold-800">
        Лімітована колекція, лише до {untilFormatter.format(new Date(`${season.until}T00:00:00`))}!
      </p>
      <ul className="mt-1 text-sm text-ink-muted">
        <li>⚡ Зроби домашнє за 2 дні — отримаєш легендарку.</li>
        <li>🌟 Супер-урок — і, можливо, легендарка випаде всій групі одразу.</li>
      </ul>
      <ul className="mt-4 grid grid-cols-4 gap-4">
        {season.items.map((item) => (
          <li key={item.id}>
            <LegendaryTile legendaryId={item.id} owned={ownedIds.has(item.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
};
