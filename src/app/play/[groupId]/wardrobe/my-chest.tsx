"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { PixelSticker } from "@/components/pixel-sticker";
import { CHEST_TITLES, weeklyTierFor } from "@/lib/chests";
import { cn } from "@/lib/cn";
import {
  findGearItem,
  GEAR_ITEMS,
  GEAR_MATERIALS,
  gearSticker,
  type GearItem,
  type GearItemId,
  type GearSlot,
} from "@/lib/gear-cards";
import type { Outfit } from "@/lib/gear-store";
import { itemLevel } from "@/lib/gear-stats";
import { plural } from "@/lib/plural";
import type { Student } from "@/lib/teacher-store";
import { ChestArt } from "./chest-art";
import { ItemDetails } from "./item-details";
import {
  INVENTORY_CELL,
  SLOT_LABELS,
  WOOD_PANEL,
  WOOD_STRIP,
  WOOD_STYLE,
} from "./game-frames";
import "./chest.css";

/** Rows of the inventory, armour first, then the tools. */
const ROWS: GearSlot[] = [
  "helmet",
  "chest",
  "legs",
  "boots",
  "sword",
  "pickaxe",
];
const COLLECTION_BLOCKS = 18;

type MyChestProps = {
  student: Student;
  counts: Map<GearItemId, number>;
  outfit: Outfit;
  sparksLeft: number;
  /** This week's work so far, 0–1, or null before any. */
  weekScore: number | null;
  friends: Student[];
  onToggle: (item: GearItem) => void;
  onUpgrade: (item: GearItem) => void;
};

/** «Мій сундук»: every item as a cell of a 6×6 inventory, one row per slot, one column per level. */
export const MyChest = ({
  student,
  counts,
  outfit,
  sparksLeft,
  weekScore,
  friends,
  onToggle,
  onUpgrade,
}: MyChestProps) => {
  const [pickedId, setPickedId] = useState<GearItemId | null>(null);
  const ownedCount = GEAR_ITEMS.filter((item) => counts.has(item.id)).length;
  const firstOwned = GEAR_ITEMS.find((item) => counts.has(item.id));
  const picked = findGearItem(
    pickedId && counts.has(pickedId) ? pickedId : (firstOwned?.id ?? ""),
  );

  return (
    <section
      aria-labelledby="my-chest-title"
      className={cn(WOOD_PANEL, "mt-6")}
      style={WOOD_STYLE}
    >
      <ChestLid
        ownedCount={ownedCount}
        sparksLeft={sparksLeft}
        weekScore={weekScore}
      />

      <div className="mt-5 grid grid-cols-[auto_1fr] items-start gap-5">
        <InventoryGrid
          counts={counts}
          outfit={outfit}
          pickedId={picked?.id ?? null}
          onPick={setPickedId}
        />
        <div className={cn(WOOD_STRIP, "p-4")}>
          {picked ? (
            <ItemDetails
              item={picked}
              count={counts.get(picked.id) ?? 0}
              isWorn={outfit[picked.slot] === picked.id}
              studentId={student.id}
              friends={friends}
              sparksLeft={sparksLeft}
              onToggle={() => onToggle(picked)}
              onUpgrade={() => onUpgrade(picked)}
            />
          ) : (
            <p className="font-display text-lg font-bold">
              Сундук поки порожній. Старайся цього тижня — і наступного отримаєш
              першу скриню з обладунками! ⛏️
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

type ChestLidProps = {
  ownedCount: number;
  sparksLeft: number;
  weekScore: number | null;
};

/** The lid: the title, the collection bar, sparks and this week's chest. */
const ChestLid = ({ ownedCount, sparksLeft, weekScore }: ChestLidProps) => (
  <header className={cn(WOOD_STRIP, "flex flex-wrap items-center gap-4 p-3")}>
    <ChestArt
      tier="wood"
      lidClassName="chest-lid"
      className="chest-closed w-16 shrink-0"
    />
    <div className="min-w-0 flex-1">
      <h2 id="my-chest-title" className="font-display text-3xl font-bold">
        Мій сундук
      </h2>
      <CollectionBar owned={ownedCount} total={GEAR_ITEMS.length} />
    </div>
    <div className="flex flex-col items-end gap-2">
      <p className="rounded-[12px] bg-surface-card px-3 py-1 font-display text-lg font-bold text-ink">
        <span aria-hidden="true">✨</span> {sparksLeft}{" "}
        {plural(sparksLeft, "іскра", "іскри", "іскор")}
      </p>
      <WeekChestHint weekScore={weekScore} />
    </div>
  </header>
);

/** «Колекція 13 / 36» as a bar of blocks. */
const CollectionBar = ({ owned, total }: { owned: number; total: number }) => {
  const filled = Math.round((owned / total) * COLLECTION_BLOCKS);

  return (
    <div className="mt-1 flex items-center gap-2">
      <span className="text-sm font-bold text-cream">Колекція</span>
      <span
        role="progressbar"
        aria-label="Зібрано речей"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={owned}
        className="flex gap-0.5 rounded-[6px] bg-ink/70 p-1"
      >
        {Array.from({ length: COLLECTION_BLOCKS }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-3.5 w-2.5 rounded-[2px]",
              index < filled ? "bg-lime-400" : "bg-ink/40",
            )}
          />
        ))}
      </span>
      <span className="font-display text-base font-bold tabular-nums">
        {owned} / {total}
      </span>
    </div>
  );
};

/** Which chest this week is heading for, so the child sees that trying harder pays. */
const WeekChestHint = ({ weekScore }: { weekScore: number | null }) => {
  const tier = weekScore === null ? null : weeklyTierFor(weekScore);
  const text =
    weekScore === null
      ? "Зроби завдання — і почнеш збирати скриню тижня"
      : tier
        ? `Цього тижня: ${CHEST_TITLES[tier].toLowerCase()}`
        : "Цього тижня поки без скрині — постарайся!";

  return (
    <p className="flex max-w-64 items-center gap-2 text-right text-sm font-bold">
      <span>
        {text}
        <span className="block text-xs font-semibold text-cream">
          Відкриється в понеділок
        </span>
      </span>
      {tier && <ChestArt tier={tier} className="w-9 shrink-0" />}
    </p>
  );
};

type InventoryGridProps = {
  counts: Map<GearItemId, number>;
  outfit: Outfit;
  pickedId: GearItemId | null;
  onPick: (id: GearItemId) => void;
};

const InventoryGrid = ({
  counts,
  outfit,
  pickedId,
  onPick,
}: InventoryGridProps) => (
  <table className="border-separate border-spacing-2">
    <caption className="sr-only">
      Речі в сундуку: рядки — що це, стовпці — рівень
    </caption>
    <thead>
      <tr>
        <td />
        {GEAR_MATERIALS.map((material) => (
          <th
            key={material}
            scope="col"
            className="font-display text-sm font-bold text-cream"
          >
            Рів. {itemLevel(material)}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {ROWS.map((slot) => (
        <tr key={slot}>
          <th
            scope="row"
            className="pr-1 text-right font-display text-sm font-bold text-cream"
          >
            {SLOT_LABELS[slot]}
          </th>
          {GEAR_MATERIALS.map((material) => {
            const item = findGearItem(`${slot}-${material}`);
            if (!item) return <td key={material} />;

            return (
              <td key={material}>
                <InventorySlot
                  item={item}
                  count={counts.get(item.id) ?? 0}
                  isWorn={outfit[slot] === item.id}
                  isPicked={pickedId === item.id}
                  onPick={() => onPick(item.id)}
                />
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  </table>
);

type InventorySlotProps = {
  item: GearItem;
  count: number;
  isWorn: boolean;
  isPicked: boolean;
  onPick: () => void;
};

/** One cell: the item with its count like in a game, a tick when worn, a faint outline when not found yet. */
const InventorySlot = ({
  item,
  count,
  isWorn,
  isPicked,
  onPick,
}: InventorySlotProps) => {
  if (count === 0) {
    return (
      <span className={cn(INVENTORY_CELL, "size-[68px]")}>
        <PixelSticker
          sticker={gearSticker(item)}
          dim
          className="size-11 opacity-20"
        />
        <span className="sr-only">{item.name}: ще не знайдено</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={isPicked}
      onClick={onPick}
      className={cn(
        INVENTORY_CELL,
        "size-[68px] bg-(--wood) hover:-translate-y-0.5",
        isPicked && "ring-4 ring-surface-card",
      )}
    >
      <PixelSticker sticker={gearSticker(item)} className="size-11" />
      {count > 1 && (
        <span
          aria-hidden="true"
          className="absolute right-0.5 bottom-0 font-display text-lg font-bold text-white [text-shadow:2px_2px_0_var(--color-ink)]"
        >
          {count}
        </span>
      )}
      {isWorn && (
        <span className="absolute -top-2 -left-2 flex size-6 items-center justify-center rounded-[7px] border-[3px] border-ink/70 bg-lime-300 text-ink">
          <Check aria-hidden="true" className="size-3.5" strokeWidth={3.5} />
        </span>
      )}
      <span className="sr-only">
        {item.name}, {count} шт.{isWorn ? ", вдягнено" : ""}
      </span>
    </button>
  );
};
