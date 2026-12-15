"use client";

import { ArrowLeft, ChevronLeft, ChevronRight, Lock, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { PixelSticker } from "@/components/pixel-sticker";
import { WorldBackdrop } from "@/components/world-backdrop";
import { cn } from "@/lib/cn";
import {
  cardDropsForStudent,
  countCards,
  findGearItem,
  GEAR_ITEMS,
  GEAR_MATERIALS,
  GEAR_SLOTS,
  gearSticker,
  MATERIAL_INFO,
  SLOT_INFO,
  type GearItem,
  type GearItemId,
  type GearSlot,
} from "@/lib/gear-cards";
import { useGearState, wearItem, type Outfit } from "@/lib/gear-store";
import { readStudentSession } from "@/lib/student-session";
import { useIsClient, useTeacherState, type Student } from "@/lib/teacher-store";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE, GAME_PANEL } from "../../_ui";
import { WorldLoader } from "../../world-loader";
import { GearCardTile } from "./gear-card-tile";
import { Kubik3D, type GearBurst } from "./kubik-3d";

const TURN_STEP_DEG = 45;
const FULL_TURN_DEG = 360;
const START_ANGLE_DEG = -20;

export const Wardrobe = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { students, completions } = useTeacherState();
  const isClient = useIsClient();

  if (!isClient) return <WorldLoader />;

  const studentId = readStudentSession(groupId);
  const student = students.find((item) => item.id === studentId && item.groupId === groupId);

  if (!student) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <WorldBackdrop />
        <div className={cn(GAME_PANEL, "max-w-lg p-8 text-center")}>
          <h1 className="font-display text-3xl font-bold text-ink">Спершу обери себе 👋</h1>
          <Link href={`/play/${groupId}`} className={cn(GAME_BUTTON_PRIMARY, "mt-6 px-8 py-4 text-xl")}>
            У мій світ
          </Link>
        </div>
      </main>
    );
  }

  const counts = countCards(cardDropsForStudent(student.id, completions));
  const friends = students.filter((item) => item.groupId === groupId && item.id !== student.id);

  return <WardrobeScreen student={student} counts={counts} friends={friends} />;
};

type WardrobeScreenProps = {
  student: Student;
  counts: Map<GearItemId, number>;
  friends: Student[];
};

const WardrobeScreen = ({ student, counts, friends }: WardrobeScreenProps) => {
  const gear = useGearState(student.id);
  const [slot, setSlot] = useState<GearSlot>("helmet");
  const [angle, setAngle] = useState(START_ANGLE_DEG);
  const [burst, setBurst] = useState<GearBurst | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const outfit = ownedOutfit(gear.outfit, counts);
  const ownedItems = GEAR_ITEMS.filter((item) => counts.has(item.id));

  const toggleItem = (item: GearItem) => {
    const isWorn = outfit[item.slot] === item.id;
    wearItem(student.id, item.slot, isWorn ? null : item.id);
    setSlot(item.slot);
    setBurst({ key: (burst?.key ?? 0) + 1, slot: item.slot, material: isWorn ? null : item.material });
    setAnnouncement(isWorn ? `Кубик зняв: ${item.name}` : `Кубик вдягнув: ${item.name}`);
  };

  const takeOff = (from: GearSlot) => {
    const item = findGearItem(outfit[from] ?? "");
    if (item) toggleItem(item);
  };

  return (
    <main className="min-h-screen p-6">
      <WorldBackdrop />
      <Link href={`/play/${student.groupId}`} className={cn(GAME_BUTTON_WHITE, "mb-6 w-max px-5 py-2.5 text-lg")}>
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />У мій світ
      </Link>

      <section aria-labelledby="wardrobe-title" className={cn(GAME_PANEL, "mx-auto max-w-5xl p-6")}>
        <h1 id="wardrobe-title" className="text-center font-display text-3xl font-bold text-ink">
          Вдягни свого Кубика
        </h1>
        <p role="status" className="sr-only">
          {announcement}
        </p>

        <div className="mt-6 grid grid-cols-[auto_1fr_auto] items-start gap-6">
          <SlotColumn outfit={outfit} selected={slot} onSelect={setSlot} />
          <div className="flex flex-col items-center">
            <div className="relative h-[420px] w-full">
              <span
                aria-hidden="true"
                className="absolute top-4 left-1/2 size-[340px] -translate-x-1/2 rounded-full bg-cream"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-9 left-1/2 h-14 w-80 -translate-x-1/2 rounded-[50%] border-2 border-line-strong bg-surface-muted"
              />
              <Kubik3D
                outfit={outfit}
                angle={angle}
                onAngleChange={setAngle}
                burst={burst}
                className="absolute inset-0"
              />
            </div>
            <TurnControl angle={angle} onTurn={(step) => setAngle(angle + step)} />
          </div>
          <MaterialColumn
            slot={slot}
            outfit={outfit}
            counts={counts}
            onWear={toggleItem}
            onTakeOff={() => takeOff(slot)}
          />
        </div>
      </section>

      <section aria-labelledby="cards-title" className={cn(GAME_PANEL, "mx-auto mt-6 max-w-5xl p-6")}>
        <h2 id="cards-title" className="font-display text-2xl font-bold text-ink">
          Мої картки
        </h2>
        <p className="mt-1 text-lg text-ink-muted">
          Зібрано {ownedItems.length} з {GEAR_ITEMS.length}. За кожен пройдений урок — 2 або 3 нові картки. Натисни
          картку, щоб вдягнути або зняти.
        </p>
        {ownedItems.length === 0 ? (
          <p className="mt-6 rounded-[20px] bg-brand-50 px-5 py-4 text-lg font-bold text-ink">
            Поки карток немає. Пройди урок — і Кубик отримає перші обладунки! ⛏️
          </p>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {ownedItems.map((item) => (
              <GearCardTile
                key={item.id}
                item={item}
                count={counts.get(item.id) ?? 0}
                isWorn={outfit[item.slot] === item.id}
                studentId={student.id}
                friends={friends}
                onToggle={() => toggleItem(item)}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
};

/** Only what the child still has a card for stays on Kubik. */
const ownedOutfit = (outfit: Outfit, counts: Map<GearItemId, number>): Outfit =>
  Object.fromEntries(Object.entries(outfit).filter(([, id]) => id && counts.has(id)));

type SlotColumnProps = { outfit: Outfit; selected: GearSlot; onSelect: (slot: GearSlot) => void };

const SlotColumn = ({ outfit, selected, onSelect }: SlotColumnProps) => (
  <fieldset className="flex flex-col items-center gap-3 rounded-[28px] bg-surface-muted px-3 py-4">
    <legend className="sr-only">Що вдягаємо</legend>
    <span aria-hidden="true" className="font-display text-sm font-bold text-ink-muted">
      Річ
    </span>
    {GEAR_SLOTS.map((slot) => {
      const worn = findGearItem(outfit[slot] ?? "");
      return (
        <button
          key={slot}
          type="button"
          aria-pressed={selected === slot}
          onClick={() => onSelect(slot)}
          className={cn(
            "flex size-16 items-center justify-center rounded-full border-[3px] bg-surface-card transition-transform focus-visible:outline-none focus-visible:shadow-focus active:scale-95",
            selected === slot ? "border-brand-600" : "border-transparent",
          )}
        >
          <PixelSticker sticker={gearSticker(worn ?? { slot, material: "iron" })} dim={!worn} className="size-10" />
          <span className="sr-only">
            {SLOT_INFO[slot].name}
            {worn ? `: ${worn.name}` : ", не вдягнено"}
          </span>
        </button>
      );
    })}
  </fieldset>
);

type MaterialColumnProps = {
  slot: GearSlot;
  outfit: Outfit;
  counts: Map<GearItemId, number>;
  onWear: (item: GearItem) => void;
  onTakeOff: () => void;
};

const MaterialColumn = ({ slot, outfit, counts, onWear, onTakeOff }: MaterialColumnProps) => (
  <fieldset className="flex flex-col items-center gap-3 rounded-[28px] bg-surface-muted px-3 py-4">
    <legend className="sr-only">Матеріал: {SLOT_INFO[slot].name}</legend>
    <span aria-hidden="true" className="font-display text-sm font-bold text-ink-muted">
      Матеріал
    </span>
    {GEAR_MATERIALS.map((material) => {
      const item = findGearItem(`${slot}-${material}`);
      if (!item) return null;
      const isOwned = counts.has(item.id);
      const isWorn = outfit[slot] === item.id;
      const [, base, shadow] = MATERIAL_INFO[material].shades;

      return (
        <button
          key={material}
          type="button"
          disabled={!isOwned}
          aria-pressed={isWorn}
          onClick={() => onWear(item)}
          title={isOwned ? item.name : `${MATERIAL_INFO[material].name}: ще немає картки`}
          className={cn(
            "relative flex size-16 items-center justify-center rounded-full border-[3px] transition-transform focus-visible:outline-none focus-visible:shadow-focus enabled:active:scale-95 disabled:opacity-35",
            isWorn ? "border-brand-600 ring-4 ring-brand-200" : "border-surface-card",
          )}
          style={{ background: `radial-gradient(circle at 35% 30%, ${base} 55%, ${shadow})` }}
        >
          {!isOwned && <Lock aria-hidden="true" className="size-5 text-ink" strokeWidth={2.5} />}
          <span className="sr-only">
            {isOwned ? item.name : `${MATERIAL_INFO[material].name}: ще немає картки`}
          </span>
        </button>
      );
    })}
    <button
      type="button"
      onClick={onTakeOff}
      disabled={!outfit[slot]}
      className={cn(GAME_BUTTON_WHITE, "mt-1 size-16 rounded-full text-ink-muted disabled:opacity-35")}
    >
      <X aria-hidden="true" className="size-6" strokeWidth={2.5} />
      <span className="sr-only">Зняти {SLOT_INFO[slot].name}</span>
    </button>
  </fieldset>
);

type TurnControlProps = { angle: number; onTurn: (step: number) => void };

const TurnControl = ({ angle, onTurn }: TurnControlProps) => {
  const shown = Math.round(((angle % FULL_TURN_DEG) + FULL_TURN_DEG) % FULL_TURN_DEG);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => onTurn(-TURN_STEP_DEG)}
        aria-label="Повернути Кубика ліворуч"
        className={cn(GAME_BUTTON_WHITE, "size-12")}
      >
        <ChevronLeft aria-hidden="true" className="size-6" strokeWidth={2.5} />
      </button>
      <span className="w-16 text-center font-display text-lg font-bold text-ink tabular-nums">{shown}°</span>
      <button
        type="button"
        onClick={() => onTurn(TURN_STEP_DEG)}
        aria-label="Повернути Кубика праворуч"
        className={cn(GAME_BUTTON_WHITE, "size-12")}
      >
        <ChevronRight aria-hidden="true" className="size-6" strokeWidth={2.5} />
      </button>
    </div>
  );
};
