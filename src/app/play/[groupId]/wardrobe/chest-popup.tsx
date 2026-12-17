"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PixelSticker } from "@/components/pixel-sticker";
import { CHEST_TITLES, testChestsFor, type WeekChest } from "@/lib/chests";
import { cn } from "@/lib/cn";
import {
  findGearItem,
  gearSticker,
  MATERIAL_INFO,
  RARITY_TITLES,
  type GearItem,
} from "@/lib/gear-cards";
import { markDropsSeen, useGearState } from "@/lib/gear-store";
import { plural } from "@/lib/plural";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE, GAME_PANEL } from "../../_ui";
import { ChestArt, chestGlow } from "./chest-art";
import "./chest.css";
import { RARITY_CARD, RARITY_CHIP } from "./rarity-styles";

const SHAKE_MS = 650;
const CARD_STAGGER_MS = 260;
const WEEK_LAST_DAY = 6;

type Phase = "closed" | "shaking" | "open";
type FullChest = WeekChest & { tier: NonNullable<WeekChest["tier"]> };

const isFull = (week: WeekChest): week is FullChest => week.tier !== null;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const dayFormatter = new Intl.DateTimeFormat("uk-UA", { day: "numeric" });
const dayMonthFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

/** «7–13 грудня», or «29 грудня – 4 січня» across months. */
const weekRange = (weekStart: string) => {
  const start = new Date(`${weekStart}T12:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + WEEK_LAST_DAY);
  return start.getMonth() === end.getMonth()
    ? `${dayFormatter.format(start)}–${dayMonthFormatter.format(end)}`
    : `${dayMonthFormatter.format(start)} – ${dayMonthFormatter.format(end)}`;
};

/** «ще 1 скриня чекає», «ще 3 скрині чекають». */
const waitingLine = (count: number) =>
  `ще ${count} ${plural(count, "скриня", "скрині", "скринь")} ${count === 1 ? "чекає" : "чекають"}`;

type ChestPopupProps = {
  groupId: string;
  studentId: string;
  weeks: WeekChest[];
};

/** Each finished week waits here once: a chest to tap open, or a kind word when the week was weak. */
export const ChestPopup = ({ groupId, studentId, weeks }: ChestPopupProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { seenLessonIds, testChests } = useGearState(studentId);
  const [opened, setOpened] = useState<FullChest | null>(null);
  const [phase, setPhase] = useState<Phase>("closed");

  const waiting = [
    ...weeks,
    ...testChestsFor(studentId, testChests, new Date()),
  ].filter((week) => !seenLessonIds.includes(week.key));
  const waitingKey = waiting.map((week) => week.key).join(",");

  useEffect(() => {
    if (waitingKey && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [waitingKey]);

  const week = opened ?? waiting[0];
  if (!week) return null;

  const showNext = () => {
    setOpened(null);
    setPhase("closed");
  };

  const closeLater = () => dialogRef.current?.close();
  const moreChests = waiting.filter((item) => item.key !== week.key).length;

  return (
    <>
      {waiting.length > 0 && (
        <WaitingChestButton
          tier={waiting[0]?.tier ?? null}
          count={waiting.length}
          onOpen={() => dialogRef.current?.showModal()}
        />
      )}
      <dialog
        ref={dialogRef}
        aria-labelledby="chest-title"
        onClose={showNext}
        className={cn(
          GAME_PANEL,
          "m-auto w-full max-w-2xl overflow-hidden p-0 text-ink backdrop:bg-ink/70",
        )}
      >
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <p className="text-base font-bold text-ink-muted">
            {week.isTest
              ? "Тестова скриня від вчительки"
              : `Тиждень ${weekRange(week.weekStart)}`}
          </p>
          {isFull(week) ? (
            <FullChestView
              groupId={groupId}
              chest={week}
              phase={phase}
              isOpened={opened !== null}
              moreChests={moreChests}
              onOpen={() => {
                const reveal = () => {
                  setOpened(week);
                  setPhase("open");
                  markDropsSeen(studentId, [week.key]);
                };
                if (prefersReducedMotion()) return reveal();
                setPhase("shaking");
                window.setTimeout(reveal, SHAKE_MS);
              }}
              onNext={showNext}
              onLater={closeLater}
            />
          ) : (
            <EmptyWeek onSeen={() => markDropsSeen(studentId, [week.key])} />
          )}
        </div>
      </dialog>
    </>
  );
};

type WaitingChestButtonProps = {
  tier: WeekChest["tier"];
  count: number;
  onOpen: () => void;
};

/** Stays on the world while chests wait, so «Пізніше» never loses one. */
const WaitingChestButton = ({
  tier,
  count,
  onOpen,
}: WaitingChestButtonProps) => (
  <button
    type="button"
    onClick={onOpen}
    className={cn(
      GAME_BUTTON_PRIMARY,
      "pointer-events-auto fixed top-6 right-6 z-20 h-[72px] gap-3 px-5 text-xl",
    )}
  >
    <ChestArt tier={tier ?? "wood"} className="chest-closed w-11" />
    {count === 1 ? "Скриня чекає!" : `Скрині чекають: ${count}`}
  </button>
);

type FullChestViewProps = {
  groupId: string;
  chest: FullChest;
  phase: Phase;
  isOpened: boolean;
  moreChests: number;
  onOpen: () => void;
  onNext: () => void;
  onLater: () => void;
};

const FullChestView = ({
  groupId,
  chest,
  phase,
  isOpened,
  moreChests,
  onOpen,
  onNext,
  onLater,
}: FullChestViewProps) => (
  <>
    <h2 id="chest-title" className="font-display text-3xl font-bold">
      {CHEST_TITLES[chest.tier]}!
    </h2>
    <ChestStage chest={chest} phase={phase} onOpen={onOpen} />
    {phase === "open" && isOpened ? (
      <OpenedActions
        groupId={groupId}
        moreWaiting={moreChests}
        onNext={onNext}
        onLater={onLater}
      />
    ) : (
      <WaitingNote count={moreChests + 1} onLater={onLater} />
    )}
  </>
);

/** A weak week: no chest, no scolding, a nudge for next week. */
const EmptyWeek = ({ onSeen }: { onSeen: () => void }) => (
  <>
    <h2 id="chest-title" className="font-display text-3xl font-bold">
      Цього тижня скрині немає
    </h2>
    <p className="max-w-md text-lg text-ink-muted">
      Скриня чекає на тих, хто старається на уроках і робить домашні. Наступного
      тижня — новий шанс! 💪
    </p>
    <button
      type="button"
      onClick={onSeen}
      autoFocus
      className={cn(GAME_BUTTON_PRIMARY, "px-8 py-4 text-xl")}
    >
      Зрозуміло
    </button>
  </>
);

type ChestStageProps = { chest: FullChest; phase: Phase; onOpen: () => void };

const ChestStage = ({ chest, phase, onOpen }: ChestStageProps) => {
  const glow = { "--chest-glow": chestGlow(chest.tier) } as CSSProperties;

  if (phase !== "open") {
    return (
      <button
        type="button"
        onClick={onOpen}
        disabled={phase === "shaking"}
        aria-label={`Відкрити: ${CHEST_TITLES[chest.tier]}`}
        className="chest-stage my-4 size-56 rounded-full focus-visible:outline-none focus-visible:shadow-focus"
        style={glow}
      >
        <ChestArt
          tier={chest.tier}
          lidClassName="chest-lid"
          className={cn(
            "w-40",
            phase === "closed" ? "chest-closed" : "chest-shaking",
          )}
        />
      </button>
    );
  }

  const cards = chest.cards.flatMap((id) => findGearItem(id) ?? []);

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="chest-stage size-32" style={glow}>
        <span aria-hidden="true" className="chest-rays" />
        <ChestArt
          tier={chest.tier}
          lidClassName="chest-lid chest-lid-open"
          className="w-24"
        />
      </div>
      <p role="status" className="sr-only">
        У скрині: {cards.map((item) => item.name).join(", ")}.
      </p>
      <ul className="flex flex-wrap justify-center gap-3">
        {cards.map((item, index) => (
          <ChestCard
            key={`${item.id}-${index}`}
            item={item}
            delayMs={index * CARD_STAGGER_MS}
          />
        ))}
      </ul>
    </div>
  );
};

const ChestCard = ({ item, delayMs }: { item: GearItem; delayMs: number }) => {
  const rarity = MATERIAL_INFO[item.material].rarity;

  return (
    <li
      className={cn(
        "chest-card flex w-36 flex-col items-center gap-1 rounded-[20px] border-[3px] border-b-8 p-3",
        RARITY_CARD[rarity],
      )}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-xs font-extrabold",
          RARITY_CHIP[rarity],
        )}
      >
        {RARITY_TITLES[rarity]}
      </span>
      <PixelSticker sticker={gearSticker(item)} className="size-16" />
      <span lang="en" className="font-display text-sm font-bold leading-tight">
        {item.en}
      </span>
      <span className="text-xs text-ink-muted">{item.name}</span>
    </li>
  );
};

const WaitingNote = ({
  count,
  onLater,
}: {
  count: number;
  onLater: () => void;
}) => (
  <>
    <p className="text-lg text-ink-muted">
      Натисни на скриню, щоб відкрити
      {count > 1 && ` · ${waitingLine(count - 1)}`}
    </p>
    <button
      type="button"
      onClick={onLater}
      className={cn(GAME_BUTTON_WHITE, "px-6 py-3 text-lg")}
    >
      Пізніше
    </button>
  </>
);

type OpenedActionsProps = {
  groupId: string;
  moreWaiting: number;
  onNext: () => void;
  onLater: () => void;
};

const OpenedActions = ({
  groupId,
  moreWaiting,
  onNext,
  onLater,
}: OpenedActionsProps) => (
  <div className="flex flex-wrap justify-center gap-3">
    {moreWaiting > 0 ? (
      <button
        type="button"
        onClick={onNext}
        autoFocus
        className={cn(GAME_BUTTON_PRIMARY, "px-8 py-4 text-xl")}
      >
        Наступна скриня ({moreWaiting})
      </button>
    ) : (
      <Link
        href={`/play/${groupId}/wardrobe`}
        onClick={onLater}
        autoFocus
        className={cn(GAME_BUTTON_PRIMARY, "px-8 py-4 text-xl")}
      >
        До персонажа
      </Link>
    )}
    <button
      type="button"
      onClick={onLater}
      className={cn(GAME_BUTTON_WHITE, "px-8 py-4 text-xl")}
    >
      {moreWaiting > 0 ? "Пізніше" : "Закрити"}
    </button>
  </div>
);
