"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Sparkles } from "@/components/hero-doodles";
import { PixelSticker } from "@/components/pixel-sticker";
import { cn } from "@/lib/cn";
import {
  findGearItem,
  GEAR_MATERIALS,
  gearSticker,
  MATERIAL_INFO,
  SLOT_INFO,
  type GearItem,
  type GearItemId,
  type GearSlot,
} from "@/lib/gear-cards";
import type { Outfit } from "@/lib/gear-store";
import {
  itemLevel,
  itemPower,
  MAX_STATS,
  STAT_INFO,
  statsFor,
  type GearStat,
  type GearStats,
} from "@/lib/gear-stats";
import { Kubik3D, type GearBurst } from "./kubik-3d";
import "./chest.css";
import {
  LevelBadge,
  SLOT_LABELS,
  STONE_CELL,
  STONE_PANEL,
  STONE_STRIP,
  STONE_STYLE,
  WOOD_SHADES,
} from "./game-frames";

const TURN_STEP_DEG = 45;
const STATS: GearStat[] = ["attack", "armour"];
const BAR_BLOCKS = 12;
/** Share of the full diamond power after which Kubik feels ready for the boss. */
const READY_SHARE = 0.5;
const ARMOUR_SLOTS: GearSlot[] = ["helmet", "chest", "legs", "boots"];
const TOOL_SLOTS: GearSlot[] = ["sword", "pickaxe"];
const GROUND_BLOCKS = 14;

const BAR_FILL: Record<GearStat, string> = {
  attack: "bg-pink-100",
  armour: "bg-lime-400",
};

export type StatPop = { key: number; stat: GearStat; delta: number };

type CharacterPanelProps = {
  studentName: string;
  outfit: Outfit;
  counts: Map<GearItemId, number>;
  slot: GearSlot;
  angle: number;
  burst: GearBurst | null;
  pops: StatPop[];
  announcement: string;
  onSelectSlot: (slot: GearSlot) => void;
  onAngleChange: (angle: number) => void;
  onWear: (item: GearItem) => void;
  onTakeOff: () => void;
};

/** «Персонаж» as a game's equipment screen: Kubik in a scene, gear slots around him, levels in a hotbar. */
export const CharacterPanel = ({
  studentName,
  outfit,
  counts,
  slot,
  angle,
  burst,
  pops,
  announcement,
  onSelectSlot,
  onAngleChange,
  onWear,
  onTakeOff,
}: CharacterPanelProps) => {
  const stats = statsFor(outfit);

  return (
    <section
      aria-labelledby="character-title"
      className={STONE_PANEL}
      style={STONE_STYLE}
    >
      <HudBar studentName={studentName} stats={stats} />
      <p role="status" className="sr-only">
        {announcement}
      </p>

      <div className="mt-5 grid grid-cols-[auto_1fr_auto] items-stretch gap-5">
        <SlotColumn
          title="Броня"
          slots={ARMOUR_SLOTS}
          outfit={outfit}
          selected={slot}
          onSelect={onSelectSlot}
        />
        <Scene
          outfit={outfit}
          stats={stats}
          angle={angle}
          burst={burst}
          pops={pops}
          onAngleChange={onAngleChange}
        />
        <div className="flex flex-col gap-3">
          <SlotColumn
            title="Зброя"
            slots={TOOL_SLOTS}
            outfit={outfit}
            selected={slot}
            onSelect={onSelectSlot}
          />
          <SelectedInfo slot={slot} outfit={outfit} />
        </div>
      </div>

      <LevelHotbar
        slot={slot}
        outfit={outfit}
        counts={counts}
        onWear={onWear}
        onTakeOff={onTakeOff}
      />
    </section>
  );
};

type HudBarProps = { studentName: string; stats: GearStats };

const HudBar = ({ studentName, stats }: HudBarProps) => (
  <header className={cn(STONE_STRIP, "flex flex-wrap items-center gap-4 p-3")}>
    <div className="flex items-center gap-3">
      <span className="flex size-14 -rotate-6 items-center justify-center rounded-[14px] border-4 border-b-[7px] border-lime-700 bg-lime-300 font-display text-2xl font-bold text-ink">
        {stats.attack + stats.armour}
      </span>
      <div className="leading-tight">
        <h1 id="character-title" className="font-display text-3xl font-bold">
          Персонаж
        </h1>
        <p className="text-sm font-bold text-ink-muted">
          {studentName} · сила {stats.attack + stats.armour}
        </p>
      </div>
    </div>
    <dl className="ml-auto flex flex-wrap gap-4">
      {STATS.map((stat) => (
        <StatBar key={stat} stat={stat} value={stats[stat]} />
      ))}
    </dl>
  </header>
);

/** A health-bar style row of blocks, full at a diamond outfit. */
const StatBar = ({ stat, value }: { stat: GearStat; value: number }) => {
  const filled = Math.round((value / MAX_STATS[stat]) * BAR_BLOCKS);

  return (
    <div className="flex items-center gap-2">
      <dt className="flex items-center gap-1.5 font-display text-base font-bold">
        <span aria-hidden="true" className="text-2xl">
          {STAT_INFO[stat].icon}
        </span>
        {STAT_INFO[stat].name}
      </dt>
      <dd className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="flex gap-0.5 rounded-[6px] bg-ink/70 p-1"
        >
          {Array.from({ length: BAR_BLOCKS }, (_, index) => (
            <span
              key={index}
              className={cn(
                "h-4 w-2.5 rounded-[2px]",
                index < filled ? BAR_FILL[stat] : "bg-ink/40",
              )}
            />
          ))}
        </span>
        <span className="w-8 font-display text-2xl font-bold tabular-nums">
          {value}
          <span className="sr-only"> з {MAX_STATS[stat]}</span>
        </span>
      </dd>
    </div>
  );
};

type SceneProps = {
  outfit: Outfit;
  stats: GearStats;
  angle: number;
  burst: GearBurst | null;
  pops: StatPop[];
  onAngleChange: (angle: number) => void;
};

/** Kubik outdoors: lilac sky, blocky clouds and a strip of grass blocks to stand on. */
const Scene = ({
  outfit,
  stats,
  angle,
  burst,
  pops,
  onAngleChange,
}: SceneProps) => (
  <div className="relative h-[440px] overflow-hidden rounded-[20px] border-4 border-ink/70 bg-gradient-to-b from-sky-700/60 via-sky-100 to-sky-100">
    <span
      aria-hidden="true"
      className="absolute top-8 left-6 h-5 w-20 rounded-[4px] bg-surface-card/80"
    />
    <span
      aria-hidden="true"
      className="absolute top-5 left-12 h-5 w-10 rounded-[4px] bg-surface-card/80"
    />
    <span
      aria-hidden="true"
      className="absolute top-20 right-8 h-5 w-24 rounded-[4px] bg-surface-card/70"
    />
    <Sparkles className="character-sparkle top-36 left-[10%] size-12 text-surface-card" />
    <Sparkles className="character-sparkle character-sparkle-late top-44 right-[10%] size-10 text-surface-card" />
    <GroundStrip />
    <SpeechBubble stats={stats} />
    <Kubik3D
      outfit={outfit}
      angle={angle}
      onAngleChange={onAngleChange}
      burst={burst}
      className="absolute inset-0"
    />
    <StatPops pops={pops} />
    <TurnButton
      direction="left"
      onTurn={() => onAngleChange(angle - TURN_STEP_DEG)}
    />
    <TurnButton
      direction="right"
      onTurn={() => onAngleChange(angle + TURN_STEP_DEG)}
    />
  </div>
);

/** Grass blocks along the bottom, alternating shades so they read as separate blocks. */
const GroundStrip = () => (
  <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex h-16">
    {Array.from({ length: GROUND_BLOCKS }, (_, index) => {
      const isEven = index % 2 === 0;
      return (
        <span key={index} className="flex flex-1 flex-col">
          <span className={cn("h-4", isEven ? "bg-lime-400" : "bg-lime-500")} />
          <span
            className="flex-1"
            style={{ background: isEven ? WOOD_SHADES.base : WOOD_SHADES.dark }}
          />
        </span>
      );
    })}
  </div>
);

/** What Kubik says depends on how ready he is for the boss. */
const kubikLine = (stats: GearStats) => {
  const total = stats.attack + stats.armour;
  if (total === 0) return "Брр, без обладунків холодно! Вдягни мене 🥶";

  const share = total / (MAX_STATS.attack + MAX_STATS.armour);
  if (share >= READY_SHARE) return "Я готовий до боса! 💪";
  if (stats.attack === 0) return "Броня є! А чим битися? Дай мені меч ⚔️";
  return "Ще трошки — і бос мені не страшний!";
};

const SpeechBubble = ({ stats }: { stats: GearStats }) => (
  <p className="absolute top-16 left-5 z-10 max-w-48 -rotate-3 rounded-[16px] border-4 border-b-[7px] border-ink/70 bg-surface-card px-3 py-2 text-center font-display text-sm font-bold text-ink">
    {kubikLine(stats)}
  </p>
);

/** «+6 🛡️» rising from Kubik after a change; the key restarts the animation. */
const StatPops = ({ pops }: { pops: StatPop[] }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-28 flex justify-center gap-4"
  >
    {pops.map((pop) => (
      <span
        key={`${pop.key}-${pop.stat}`}
        className={cn(
          "stat-pop rounded-[12px] border-4 border-b-[7px] px-3 py-1 font-display text-2xl font-bold",
          pop.delta > 0
            ? "border-lime-700 bg-lime-300 text-ink"
            : "border-ink/70 bg-surface-muted text-ink-muted",
        )}
      >
        {pop.delta > 0 ? "+" : ""}
        {pop.delta} {STAT_INFO[pop.stat].icon}
      </span>
    ))}
  </div>
);

const TurnButton = ({
  direction,
  onTurn,
}: {
  direction: "left" | "right";
  onTurn: () => void;
}) => {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      onClick={onTurn}
      aria-label={
        direction === "left"
          ? "Повернути Кубика ліворуч"
          : "Повернути Кубика праворуч"
      }
      className={cn(
        "absolute bottom-20 flex size-11 items-center justify-center rounded-[12px] border-4 border-b-[7px] border-ink/70 bg-surface-card text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 active:border-b-4",
        direction === "left" ? "left-3" : "right-3",
      )}
    >
      <Icon aria-hidden="true" className="size-6" strokeWidth={3} />
    </button>
  );
};

type SlotColumnProps = {
  title: string;
  slots: GearSlot[];
  outfit: Outfit;
  selected: GearSlot;
  onSelect: (slot: GearSlot) => void;
};

/** Equipment slots as square inventory cells, with the worn item's level in the corner. */
const SlotColumn = ({
  title,
  slots,
  outfit,
  selected,
  onSelect,
}: SlotColumnProps) => (
  <fieldset className="flex flex-col items-center gap-3">
    <legend className="mb-1 w-full text-center font-display text-sm font-bold tracking-wide text-ink-muted uppercase">
      {title}
    </legend>
    {slots.map((slot) => {
      const worn = findGearItem(outfit[slot] ?? "");
      const isSelected = selected === slot;

      return (
        <button
          key={slot}
          type="button"
          aria-pressed={isSelected}
          onClick={() => onSelect(slot)}
          className={cn(
            STONE_CELL,
            "size-[88px] hover:-translate-y-0.5",
            isSelected && "ring-4 ring-lime-300",
          )}
        >
          <PixelSticker
            sticker={gearSticker(worn ?? { slot, material: "iron" })}
            dim={!worn}
            className={cn("size-14", !worn && "opacity-40")}
          />
          {worn && <LevelBadge level={itemLevel(worn.material)} />}
          <span className="sr-only">
            {SLOT_LABELS[slot]}
            {worn ? `: ${worn.name}` : ", порожньо"}
          </span>
        </button>
      );
    })}
  </fieldset>
);

/** The chosen slot's worn item, like a game's tooltip card. */
const SelectedInfo = ({ slot, outfit }: { slot: GearSlot; outfit: Outfit }) => {
  const worn = findGearItem(outfit[slot] ?? "");
  const power = worn ? itemPower(worn) : null;

  return (
    <div className="w-[188px] flex-1 rounded-[16px] border-4 border-(--stone-dark) bg-(--stone-light) p-3">
      <p className="font-display text-lg font-bold">{SLOT_LABELS[slot]}</p>
      {worn && power ? (
        <>
          <p className="text-sm text-ink-muted">{worn.name}</p>
          <p className="mt-2 inline-block rounded-[8px] bg-lime-300 px-2 py-0.5 font-display text-base font-bold text-ink">
            {STAT_INFO[power.stat].icon} +{power.points}
          </p>
        </>
      ) : (
        <p className="text-sm text-ink-muted">
          Порожньо. Обери рівень унизу 👇
        </p>
      )}
    </div>
  );
};

type LevelHotbarProps = {
  slot: GearSlot;
  outfit: Outfit;
  counts: Map<GearItemId, number>;
  onWear: (item: GearItem) => void;
  onTakeOff: () => void;
};

/** A game hotbar of the six levels of the chosen slot: tap one to put it on. */
const LevelHotbar = ({
  slot,
  outfit,
  counts,
  onWear,
  onTakeOff,
}: LevelHotbarProps) => (
  <fieldset
    className={cn(
      STONE_STRIP,
      "mt-5 flex flex-wrap items-end justify-center gap-3 p-4",
    )}
  >
    <legend className="sr-only">Рівень речі: {SLOT_LABELS[slot]}</legend>
    <p
      aria-hidden="true"
      className="w-full text-center font-display text-sm font-bold tracking-wide text-ink-muted uppercase"
    >
      Рівень речі · {SLOT_LABELS[slot]}
    </p>
    {GEAR_MATERIALS.map((material) => {
      const item = findGearItem(`${slot}-${material}`);
      if (!item) return null;

      return (
        <HotbarCell
          key={material}
          item={item}
          isOwned={counts.has(item.id)}
          isWorn={outfit[slot] === item.id}
          onWear={() => onWear(item)}
        />
      );
    })}
    <button
      type="button"
      onClick={onTakeOff}
      disabled={!outfit[slot]}
      className="flex h-[88px] w-20 flex-col items-center justify-center gap-1 rounded-[14px] border-4 border-b-8 border-ink/70 bg-surface-card font-display text-sm font-bold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 active:border-b-4 disabled:opacity-40"
    >
      <X aria-hidden="true" className="size-6" strokeWidth={3} />
      Зняти
      <span className="sr-only">{SLOT_INFO[slot].name}</span>
    </button>
  </fieldset>
);

type HotbarCellProps = {
  item: GearItem;
  isOwned: boolean;
  isWorn: boolean;
  onWear: () => void;
};

const HotbarCell = ({ item, isOwned, isWorn, onWear }: HotbarCellProps) => {
  const level = itemLevel(item.material);

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        disabled={!isOwned}
        aria-pressed={isWorn}
        onClick={onWear}
        aria-label={`Рівень ${level}: ${isOwned ? item.name : "ще не знайдено"}`}
        className={cn(
          STONE_CELL,
          "size-[88px] enabled:hover:-translate-y-1",
          isWorn && "bg-(--stone-light) ring-4 ring-lime-300",
          isOwned && !isWorn && "bg-(--stone)",
        )}
      >
        {isOwned ? (
          <PixelSticker sticker={gearSticker(item)} className="size-14" />
        ) : (
          <span
            aria-hidden="true"
            className="font-display text-4xl font-bold text-(--stone-light)"
          >
            ?
          </span>
        )}
        <LevelBadge level={level} />
      </button>
      <span
        className={cn(
          "font-display text-xs font-bold",
          isWorn ? "text-lime-300" : "text-ink-muted",
        )}
      >
        {isWorn
          ? "Вдягнено"
          : isOwned
            ? "Вдягти"
            : MATERIAL_INFO[item.material].name}
      </span>
    </div>
  );
};
