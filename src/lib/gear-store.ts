"use client";

/*
  What a child wears, which card drops they have already opened, and the swaps they offered.
  Kept in this browser only until there's a database: losing it just undresses Kubik
  or shows the "new cards" popup again.
*/

import { useSyncExternalStore } from "react";
import { GEAR_SLOTS, findGearItem, type GearItemId, type GearSlot } from "./gear-cards";

export type Outfit = Partial<Record<GearSlot, GearItemId>>;

export type TradeOffer = {
  id: string;
  itemId: GearItemId;
  friendId: string;
  createdAt: string;
};

type GearState = { outfit: Outfit; seenLessonIds: string[]; offers: TradeOffer[] };

const EMPTY: GearState = { outfit: {}, seenLessonIds: [], offers: [] };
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

const parseState = (raw: string | null): GearState => {
  if (!raw) return EMPTY;
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null) return EMPTY;

  const record = parsed as Record<string, unknown>;
  const seen = Array.isArray(record.seenLessonIds) ? record.seenLessonIds : [];
  return {
    outfit: parseOutfit(record.outfit),
    seenLessonIds: seen.filter((id): id is string => typeof id === "string"),
    offers: parseOffers(record.offers),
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
