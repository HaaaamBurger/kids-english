"use client";

/*
  What a child wears, which chests they have already opened, their upgrades and the swaps they offered.
  Kept in this browser only until there's a database: losing it just undresses Kubik
  or shows the "new cards" popup again.
*/

import { useSyncExternalStore } from "react";
import { GEAR_SLOTS, findGearItem, type GearItemId, type GearSlot } from "./gear-cards";
import type { GearUpgrade } from "./gear-upgrades";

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
const CHANGE_EVENT = "kids-english.gear-change";

const keyFor = (studentId: string) => `kids-english.gear.${studentId}`;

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

const parseState = (raw: string | null): GearState => {
  if (!raw) return EMPTY;
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null) return EMPTY;

  const record = parsed as Record<string, unknown>;
  const seen = Array.isArray(record.seenLessonIds) ? record.seenLessonIds : [];
  const testChests = Array.isArray(record.testChests) ? record.testChests : [];
  return {
    outfit: parseOutfit(record.outfit),
    seenLessonIds: seen.filter((id): id is string => typeof id === "string"),
    offers: parseOffers(record.offers),
    upgrades: parseUpgrades(record.upgrades),
    testChests: testChests.filter((key): key is string => typeof key === "string"),
  };
};

const cache = new Map<string, { raw: string | null; state: GearState }>();

const readGearState = (studentId: string): GearState => {
  try {
    const raw = window.localStorage.getItem(keyFor(studentId));
    const cached = cache.get(studentId);
    if (cached && cached.raw === raw) return cached.state;

    const state = parseState(raw);
    cache.set(studentId, { raw, state });
    return state;
  } catch {
    return EMPTY;
  }
};

const writeGearState = (studentId: string, change: (state: GearState) => GearState) => {
  try {
    const next = change(readGearState(studentId));
    window.localStorage.setItem(keyFor(studentId), JSON.stringify(next));
  } catch {
    // Storage blocked: the change lives until the page reloads.
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

export const useGearState = (studentId: string) =>
  useSyncExternalStore(
    subscribe,
    () => readGearState(studentId),
    () => EMPTY,
  );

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
