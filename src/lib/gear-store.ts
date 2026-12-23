"use client";

/*
  What a child wears, which chests they have already opened, their upgrades and the swaps they offered.
  Saved on the backend with the child's results (one JSON per child), so every device of theirs sees it.
*/

import { GEAR_SLOTS, findGearItem, type GearItemId, type GearSlot } from "./gear-cards";
import type { GearUpgrade } from "./gear-upgrades";
import { readTeacherState, setGearState, useTeacherState } from "./teacher-store";

export type Outfit = Partial<Record<GearSlot, GearItemId>>;

export type TradeOffer = {
  id: string;
  itemId: GearItemId;
  friendId: string;
  createdAt: string;
};

type GearState = {
  outfit: Outfit;
  /** Keys of the chests already opened ("week:2026-12-07"). */
  seenLessonIds: string[];
  offers: TradeOffer[];
  upgrades: GearUpgrade[];
  /** Test chests the teacher gave on this device ("test:<time>"). */
  testChests: string[];
};

const EMPTY: GearState = { outfit: {}, seenLessonIds: [], offers: [], upgrades: [], testChests: [] };

/** Where gear lived before the backend; read once to carry it over. */
const legacyKeyFor = (studentId: string) => `kids-english.gear.${studentId}`;

const parseOutfit = (raw: unknown): Outfit => {
  if (typeof raw !== "object" || raw === null) return {};

  const entries = GEAR_SLOTS.flatMap((slot) => {
    const item = findGearItem(String((raw as Record<string, unknown>)[slot] ?? ""));
    return item && item.slot === slot ? [[slot, item.id] as const] : [];
  });

  return Object.fromEntries(entries);
};

const parseOffers = (raw: unknown): TradeOffer[] =>
  Array.isArray(raw)
    ? raw.filter(
        (offer): offer is TradeOffer =>
          typeof offer?.id === "string" &&
          typeof offer?.friendId === "string" &&
          typeof offer?.createdAt === "string" &&
          Boolean(findGearItem(offer?.itemId)),
      )
    : [];

const parseUpgrades = (raw: unknown): GearUpgrade[] =>
  Array.isArray(raw)
    ? raw.filter(
        (upgrade): upgrade is GearUpgrade =>
          typeof upgrade?.at === "string" && Boolean(findGearItem(upgrade?.from)),
      )
    : [];

const onlyStrings = (raw: unknown) =>
  Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string") : [];

const parseState = (raw: unknown): GearState => {
  if (typeof raw !== "object" || raw === null) return EMPTY;

  const record = raw as Record<string, unknown>;
  return {
    outfit: parseOutfit(record.outfit),
    seenLessonIds: onlyStrings(record.seenLessonIds),
    offers: parseOffers(record.offers),
    upgrades: parseUpgrades(record.upgrades),
    testChests: onlyStrings(record.testChests),
  };
};

/** The same saved object always gives the same parsed state, so screens don't re-render for nothing. */
const parsed = new WeakMap<object, GearState>();

const toGearState = (raw: unknown): GearState => {
  if (typeof raw !== "object" || raw === null) return EMPTY;
  const cached = parsed.get(raw) ?? parseState(raw);
  parsed.set(raw, cached);
  return cached;
};

const readGearState = (studentId: string) => toGearState(readTeacherState().gearStates?.[studentId]);

export const useGearState = (studentId: string) => toGearState(useTeacherState().gearStates?.[studentId]);

const writeGearState = (studentId: string, change: (state: GearState) => GearState) =>
  setGearState(studentId, change(readGearState(studentId)));

const readLegacyGear = (studentId: string) => {
  try {
    const raw = window.localStorage.getItem(legacyKeyFor(studentId));
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
};

/** Once, on the child's device: gear kept in this browser before the backend moves to the backend. */
export const importLegacyGear = (studentId: string) => {
  const legacy = readLegacyGear(studentId);
  if (legacy === null) return;
  if (!readTeacherState().gearStates?.[studentId]) setGearState(studentId, parseState(legacy));
  window.localStorage.removeItem(legacyKeyFor(studentId));
};

export const wearItem = (studentId: string, slot: GearSlot, itemId: GearItemId | null) =>
  writeGearState(studentId, (state) => {
    const outfit = { ...state.outfit };
    if (itemId) outfit[slot] = itemId;
    else delete outfit[slot];
    return { ...state, outfit };
  });

export const markDropsSeen = (studentId: string, lessonIds: string[]) =>
  writeGearState(studentId, (state) => ({
    ...state,
    seenLessonIds: [...new Set([...state.seenLessonIds, ...lessonIds])],
  }));

export const offerTrade = (studentId: string, itemId: GearItemId, friendId: string) =>
  writeGearState(studentId, (state) => ({
    ...state,
    offers: [
      ...state.offers.filter((offer) => offer.itemId !== itemId),
      { id: crypto.randomUUID(), itemId, friendId, createdAt: new Date().toISOString() },
    ],
  }));

export const cancelTrade = (studentId: string, offerId: string) =>
  writeGearState(studentId, (state) => ({
    ...state,
    offers: state.offers.filter((offer) => offer.id !== offerId),
  }));

const TEST_CHESTS_PER_GIFT = 3;

/** Three golden test chests, a spark each, to show the child (or parents) how chests and upgrades work. */
export const giveTestChests = (studentId: string) =>
  writeGearState(studentId, (state) => {
    const at = new Date().toISOString();
    const keys = Array.from({ length: TEST_CHESTS_PER_GIFT }, (_, index) => `test:${at}:${index}`);
    return { ...state, testChests: [...state.testChests, ...keys] };
  });

/** Two cards of the item and a spark become the next material; what was worn stays worn, one step better. */
export const upgradeItem = (studentId: string, from: GearItemId, to: GearItemId, slot: GearSlot) =>
  writeGearState(studentId, (state) => ({
    ...state,
    outfit: state.outfit[slot] === from ? { ...state.outfit, [slot]: to } : state.outfit,
    upgrades: [...state.upgrades, { from, at: new Date().toISOString() }],
  }));
