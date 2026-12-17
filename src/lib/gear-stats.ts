/*
  Kubik's attack and armour, from what he wears. The better the material, the more points; the sword
  hits hardest and the chestplate guards most. The boss fight on a test uses these numbers.
*/

import {
  findGearItem,
  GEAR_MATERIALS,
  GEAR_SLOTS,
  type GearItem,
  type GearMaterial,
  type GearSlot,
} from "./gear-cards";
import type { Outfit } from "./gear-store";

export type GearStat = "attack" | "armour";
export type GearStats = Record<GearStat, number>;

export const STAT_INFO: Record<GearStat, { name: string; icon: string }> = {
  attack: { name: "Атака", icon: "⚔️" },
  armour: { name: "Броня", icon: "🛡️" },
};

/** «Рівень речі»: leather is 1, diamond is 6. */
export const itemLevel = (material: GearMaterial) => GEAR_MATERIALS.indexOf(material) + 1;

const SLOT_POWER: Record<GearSlot, { stat: GearStat; perLevel: number }> = {
  helmet: { stat: "armour", perLevel: 1 },
  chest: { stat: "armour", perLevel: 2 },
  legs: { stat: "armour", perLevel: 2 },
  boots: { stat: "armour", perLevel: 1 },
  pickaxe: { stat: "attack", perLevel: 1 },
  sword: { stat: "attack", perLevel: 3 },
};

/** What one item adds: «⚔️ +9» for a gold sword. */
export const itemPower = (item: Pick<GearItem, "slot" | "material">) => {
  const { stat, perLevel } = SLOT_POWER[item.slot];
  return { stat, points: perLevel * itemLevel(item.material) };
};

const NO_STATS: GearStats = { attack: 0, armour: 0 };

export const statsFor = (outfit: Outfit): GearStats =>
  Object.values(outfit)
    .flatMap((id) => findGearItem(id ?? "") ?? [])
    .reduce((stats, item) => {
      const { stat, points } = itemPower(item);
      return { ...stats, [stat]: stats[stat] + points };
    }, NO_STATS);

const TOP_MATERIAL = GEAR_MATERIALS[GEAR_MATERIALS.length - 1] ?? "diamond";

/** The stats of a full diamond outfit, the top of the bars. */
export const MAX_STATS: GearStats = GEAR_SLOTS.reduce((stats, slot) => {
  const { stat, points } = itemPower({ slot, material: TOP_MATERIAL });
  return { ...stats, [stat]: stats[stat] + points };
}, NO_STATS);
