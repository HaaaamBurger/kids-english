"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { WorldBackdrop } from "@/components/world-backdrop";
import { cn } from "@/lib/cn";
import {
  chestInputsFor,
  countCards,
  sparksEarned,
  testChestsFor,
  thisWeekScore,
  weekChestsFor,
  type WeekChest,
} from "@/lib/chests";
import {
  findGearItem,
  type GearItem,
  type GearItemId,
  type GearSlot,
} from "@/lib/gear-cards";
import {
  upgradeItem,
  useGearState,
  wearItem,
  type Outfit,
} from "@/lib/gear-store";
import { statsFor } from "@/lib/gear-stats";
import { applyUpgrades, upgradedItemId } from "@/lib/gear-upgrades";
import { readStudentSession } from "@/lib/student-session";
import {
  useIsClient,
  useTeacherState,
  type Student,
} from "@/lib/teacher-store";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE, GAME_PANEL } from "../../_ui";
import { WorldLoader } from "../../world-loader";
import { CharacterPanel, type StatPop } from "./character-panel";
import { type GearBurst } from "./kubik-3d";
import { MyChest } from "./my-chest";

const START_ANGLE_DEG = -20;

export const Wardrobe = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { students, completions, feedback, lessons } = useTeacherState();
  const isClient = useIsClient();

  if (!isClient) return <WorldLoader />;

  const studentId = readStudentSession(groupId);
  const student = students.find(
    (item) => item.id === studentId && item.groupId === groupId,
  );

  if (!student) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <WorldBackdrop />
        <div className={cn(GAME_PANEL, "max-w-lg p-8 text-center")}>
          <h1 className="font-display text-3xl font-bold text-ink">
            Спершу обери себе 👋
          </h1>
          <Link
            href={`/play/${groupId}`}
            className={cn(GAME_BUTTON_PRIMARY, "mt-6 px-8 py-4 text-xl")}
          >
            У мій світ
          </Link>
        </div>
      </main>
    );
  }

  const inputs = chestInputsFor(
    { completions, feedback, lessons },
    student,
    new Date(),
  );
  const weeks = weekChestsFor(inputs);
  const friends = students.filter(
    (item) => item.groupId === groupId && item.id !== student.id,
  );

  return (
    <WardrobeScreen
      student={student}
      weeks={weeks}
      sparks={sparksEarned(inputs)}
      weekScore={thisWeekScore(inputs)}
      friends={friends}
    />
  );
};

type WardrobeScreenProps = {
  student: Student;
  weeks: WeekChest[];
  /** Sparks earned so far, before the ones spent on upgrades. */
  sparks: number;
  weekScore: number | null;
  friends: Student[];
};

const WardrobeScreen = ({
  student,
  weeks,
  sparks,
  weekScore,
  friends,
}: WardrobeScreenProps) => {
  const gear = useGearState(student.id);
  const chestCounts = countCards([
    ...weeks,
    ...testChestsFor(student.id, gear.testChests, new Date()),
  ]);
  const { counts, sparksSpent } = applyUpgrades(chestCounts, gear.upgrades);
  const sparksLeft = Math.max(0, sparks + gear.testChests.length - sparksSpent);
  const [slot, setSlot] = useState<GearSlot>("helmet");
  const [angle, setAngle] = useState(START_ANGLE_DEG);
  const [burst, setBurst] = useState<GearBurst | null>(null);
  const [pops, setPops] = useState<StatPop[]>([]);
  const [announcement, setAnnouncement] = useState("");

  const outfit = ownedOutfit(gear.outfit, counts);

  const showChange = (
    item: GearItem,
    next: GearItem | null,
    message: string,
  ) => {
    const key = (burst?.key ?? 0) + 1;
    const nextOutfit = { ...outfit, [item.slot]: next?.id };
    if (!next) delete nextOutfit[item.slot];

    setSlot(item.slot);
    setBurst({ key, slot: item.slot, material: next?.material ?? null });
    setPops(statChanges(outfit, nextOutfit, key));
    setAnnouncement(message);
  };

  const toggleItem = (item: GearItem) => {
    const isWorn = outfit[item.slot] === item.id;
    wearItem(student.id, item.slot, isWorn ? null : item.id);
    showChange(
      item,
      isWorn ? null : item,
      isWorn ? `Кубик зняв: ${item.name}` : `Кубик вдягнув: ${item.name}`,
    );
  };

  const upgrade = (item: GearItem) => {
    const to = findGearItem(upgradedItemId(item.id) ?? "");
    if (!to) return;

    const wasWorn = outfit[item.slot] === item.id;
    upgradeItem(student.id, item.id, to.id, item.slot);
    showChange(
      item,
      wasWorn ? to : (findGearItem(outfit[item.slot] ?? "") ?? null),
      `Покращено: ${item.name} → ${to.name}`,
    );
  };

  const takeOff = () => {
    const item = findGearItem(outfit[slot] ?? "");
    if (item) toggleItem(item);
  };

  return (
    <main className="min-h-screen p-6">
      <WorldBackdrop />
      <Link
        href={`/play/${student.groupId}`}
        className={cn(GAME_BUTTON_WHITE, "mb-6 w-max px-5 py-2.5 text-lg")}
      >
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />У
        мій світ
      </Link>

      <CharacterPanel
        studentName={student.name}
        outfit={outfit}
        counts={counts}
        slot={slot}
        angle={angle}
        burst={burst}
        pops={pops}
        announcement={announcement}
        onSelectSlot={setSlot}
        onAngleChange={setAngle}
        onWear={toggleItem}
        onTakeOff={takeOff}
      />

      <MyChest
        student={student}
        counts={counts}
        outfit={outfit}
        sparksLeft={sparksLeft}
        weekScore={weekScore}
        friends={friends}
        onToggle={toggleItem}
        onUpgrade={upgrade}
      />
    </main>
  );
};

/** How attack and armour moved, for the «+6 🛡️» pops. */
const statChanges = (before: Outfit, after: Outfit, key: number): StatPop[] => {
  const was = statsFor(before);
  const now = statsFor(after);
  return (["attack", "armour"] as const)
    .map((stat) => ({ key, stat, delta: now[stat] - was[stat] }))
    .filter((pop) => pop.delta !== 0);
};

/** Only what the child still has a card for stays on Kubik. */
const ownedOutfit = (outfit: Outfit, counts: Map<GearItemId, number>): Outfit =>
  Object.fromEntries(
    Object.entries(outfit).filter(([, id]) => id && counts.has(id)),
  );
