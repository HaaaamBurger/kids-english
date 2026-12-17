/*
  Upgrades ("покращення"): two cards of the same item and one spark make that item one step better:
  leather → iron → bronze → gold → emerald → diamond. Duplicates alone are not enough: the spark
  comes only from great work, so the best gear is earned step by step.
*/

import { GEAR_MATERIALS, type GearItemId, type GearMaterial, type GearSlot } from "./gear-cards";

export const CARDS_PER_UPGRADE = 2;
export const SPARKS_PER_UPGRADE = 1;

export type GearUpgrade = { from: GearItemId; at: string };

const splitItemId = (id: GearItemId) => {
  const [slot, material] = id.split("-") as [GearSlot, GearMaterial];
  return { slot, material };
};

/** The same item one material better, or null for diamond. */
export const upgradedItemId = (id: GearItemId): GearItemId | null => {
  const { slot, material } = splitItemId(id);
  const next = GEAR_MATERIALS[GEAR_MATERIALS.indexOf(material) + 1];
  return next ? `${slot}-${next}` : null;
};

/** The cards after the upgrades; an upgrade the cards no longer allow is skipped. */
export const applyUpgrades = (chestCounts: Map<GearItemId, number>, upgrades: GearUpgrade[]) => {
  const counts = new Map(chestCounts);
  let applied = 0;

  for (const { from } of upgrades) {
    const to = upgradedItemId(from);
    if (!to || (counts.get(from) ?? 0) < CARDS_PER_UPGRADE) continue;

    counts.set(from, (counts.get(from) ?? 0) - CARDS_PER_UPGRADE);
    if (counts.get(from) === 0) counts.delete(from);
    counts.set(to, (counts.get(to) ?? 0) + 1);
    applied += 1;
  }

  return { counts, sparksSpent: applied * SPARKS_PER_UPGRADE };
};

export const canUpgrade = (id: GearItemId, count: number, sparksLeft: number) =>
  upgradedItemId(id) !== null && count >= CARDS_PER_UPGRADE && sparksLeft >= SPARKS_PER_UPGRADE;
