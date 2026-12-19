"use client";

import { ArrowLeftRight, ArrowUp, Check, X } from "lucide-react";
import { useRef, useState } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { PixelSticker } from "@/components/pixel-sticker";
import { cn } from "@/lib/cn";
import {
  findGearItem,
  gearSticker,
  MATERIAL_INFO,
  RARITY_TITLES,
  type GearItem,
} from "@/lib/gear-cards";
import { cancelTrade, offerTrade, useGearState } from "@/lib/gear-store";
import { itemLevel, itemPower, STAT_INFO } from "@/lib/gear-stats";
import {
  canUpgrade,
  CARDS_PER_UPGRADE,
  upgradedItemId,
} from "@/lib/gear-upgrades";
import type { Student } from "@/lib/teacher-store";
import { RARITY_CHIP } from "./rarity-styles";
import { INVENTORY_CELL, LevelBadge } from "./game-frames";
import {
  GAME_BUTTON_LIME,
  GAME_BUTTON_PRIMARY,
  GAME_BUTTON_WHITE,
  GAME_PANEL,
} from "../../_ui";

type ItemDetailsProps = {
  item: GearItem;
  count: number;
  isWorn: boolean;
  studentId: string;
  friends: Student[];
  sparksLeft: number;
  onToggle: () => void;
  onUpgrade: () => void;
};

/** The chosen chest item, like a game's tooltip card: what it is, what it gives, and what to do with it. */
export const ItemDetails = ({
  item,
  count,
  isWorn,
  studentId,
  friends,
  sparksLeft,
  onToggle,
  onUpgrade,
}: ItemDetailsProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { offers } = useGearState(studentId);
  const offer = offers.find((candidate) => candidate.itemId === item.id);
  const offeredTo = friends.find((friend) => friend.id === offer?.friendId);
  const rarity = MATERIAL_INFO[item.material].rarity;
  const power = itemPower(item);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className={cn(INVENTORY_CELL, "size-24 shrink-0")}>
          <PixelSticker sticker={gearSticker(item)} className="size-16" />
          <LevelBadge level={itemLevel(item.material)} />
        </span>
        <div className="min-w-0">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-extrabold",
              RARITY_CHIP[rarity],
            )}
          >
            {RARITY_TITLES[rarity]}
          </span>
          <p
            lang="en"
            className="mt-1 font-display text-xl leading-tight font-bold"
          >
            {item.en}
          </p>
          <p className="text-sm text-cream">{item.name}</p>
        </div>
      </div>

      <p className="flex flex-wrap gap-2 font-display text-base font-bold">
        <span className="rounded-[8px] bg-lime-300 px-2 py-0.5 text-ink">
          {STAT_INFO[power.stat].icon} +{power.points}
        </span>
        <span className="rounded-[8px] bg-surface-card px-2 py-0.5 text-ink">
          У сундуку: {count}
        </span>
      </p>

      <button
        type="button"
        aria-pressed={isWorn}
        onClick={onToggle}
        className={cn(
          isWorn ? GAME_BUTTON_WHITE : GAME_BUTTON_LIME,
          "py-2.5 text-lg",
        )}
      >
        {isWorn ? (
          <>
            <X aria-hidden="true" className="size-5" strokeWidth={2.75} />
            Зняти
          </>
        ) : (
          <>
            <Check aria-hidden="true" className="size-5" strokeWidth={3} />
            Вдягти
          </>
        )}
        <span className="sr-only">: {item.name}</span>
      </button>

      <UpgradeButton
        item={item}
        count={count}
        sparksLeft={sparksLeft}
        onUpgrade={onUpgrade}
      />

      {count > 1 && !offer && (
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className={cn(GAME_BUTTON_WHITE, "py-2 text-base")}
        >
          <ArrowLeftRight
            aria-hidden="true"
            className="size-5"
            strokeWidth={2.5}
          />
          Обміняти зайву
          <span className="sr-only">: {item.name}</span>
        </button>
      )}
      {offer && (
        <p className="flex items-center justify-between gap-2 rounded-[16px] bg-lime-100 px-3 py-2 text-sm font-bold text-lime-700">
          Обмін для: {offeredTo?.name ?? "друга"}
          <button
            type="button"
            onClick={() => cancelTrade(studentId, offer.id)}
            className="rounded-[10px] px-2 py-1 text-ink underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            Скасувати
          </button>
        </p>
      )}

      {count > 1 && (
        <TradeDialog
          dialogRef={dialogRef}
          item={item}
          studentId={studentId}
          friends={friends}
        />
      )}
    </div>
  );
};

type UpgradeButtonProps = {
  item: GearItem;
  count: number;
  sparksLeft: number;
  onUpgrade: () => void;
};

/** «2 картки + ✨ → краща річ»: shown once the child has two of a card; waits for a spark if there's none. */
const UpgradeButton = ({
  item,
  count,
  sparksLeft,
  onUpgrade,
}: UpgradeButtonProps) => {
  const better = findGearItem(upgradedItemId(item.id) ?? "");
  if (!better || count < CARDS_PER_UPGRADE) return null;

  const isReady = canUpgrade(item.id, count, sparksLeft);

  return (
    <button
      type="button"
      onClick={onUpgrade}
      disabled={!isReady}
      className={cn(
        GAME_BUTTON_PRIMARY,
        "flex-col gap-0 py-2 text-base disabled:opacity-60",
      )}
    >
      <span className="flex items-center gap-1.5">
        <ArrowUp aria-hidden="true" className="size-5" strokeWidth={2.75} />
        Покращити
      </span>
      <span className="text-xs font-semibold opacity-90">
        {isReady
          ? `${CARDS_PER_UPGRADE} картки + ✨ → ${better.name}`
          : "потрібна ✨ іскра"}
      </span>
    </button>
  );
};

type TradeDialogProps = {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  item: GearItem;
  studentId: string;
  friends: Student[];
};

/** Swaps are local for now: the offer is remembered here, and the friends swap for real in class. */
const TradeDialog = ({
  dialogRef,
  item,
  studentId,
  friends,
}: TradeDialogProps) => {
  const [friendId, setFriendId] = useState("");
  const titleId = `trade-${item.id}`;
  const close = () => dialogRef.current?.close();

  const sendOffer = () => {
    if (!friendId) return;
    offerTrade(studentId, item.id, friendId);
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className={cn(
        GAME_PANEL,
        "m-auto max-h-[90vh] w-full max-w-lg overflow-y-auto p-0 text-ink backdrop:bg-ink/50",
      )}
    >
      <div className="relative flex flex-col gap-5 p-7">
        <button
          type="button"
          onClick={close}
          aria-label="Закрити обмін"
          className={cn(GAME_BUTTON_WHITE, "absolute top-5 right-5 size-12")}
        >
          <X aria-hidden="true" className="size-6" strokeWidth={2.5} />
        </button>
        <div className="flex items-center gap-4 pr-14">
          <PixelSticker
            sticker={gearSticker(item)}
            className="size-16 shrink-0"
          />
          <div>
            <h3 id={titleId} className="font-display text-2xl font-bold">
              Обміняти зайву картку
            </h3>
            <p className="text-ink-muted">
              <span lang="en">{item.en}</span> · {item.name}
            </p>
          </div>
        </div>
        <p className="rounded-[18px] bg-brand-50 px-4 py-3 text-base text-ink">
          Обери друга, якому запропонуєш обмін. Покажи йому цю картку на уроці —
          і домовтеся, що він дасть тобі натомість 🤝
        </p>

        {friends.length === 0 ? (
          <p className="text-lg font-bold text-ink-muted">
            У групі поки немає друзів для обміну.
          </p>
        ) : (
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="sr-only">Кому запропонувати</legend>
            {friends.map((friend) => (
              <label
                key={friend.id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-[18px] border-[3px] p-2 has-focus-visible:shadow-focus",
                  friendId === friend.id
                    ? "border-brand-600 bg-brand-50"
                    : "border-ink/10 bg-surface-card",
                )}
              >
                <input
                  type="radio"
                  name={titleId}
                  value={friend.id}
                  checked={friendId === friend.id}
                  onChange={() => setFriendId(friend.id)}
                  className="sr-only"
                />
                <GroupAvatar avatar={friend.avatar} size="sm" />
                <span className="font-bold">{friend.name}</span>
              </label>
            ))}
          </fieldset>
        )}

        <button
          type="button"
          onClick={sendOffer}
          disabled={!friendId}
          className={cn(
            GAME_BUTTON_PRIMARY,
            "py-3 text-xl disabled:opacity-50",
          )}
        >
          <ArrowLeftRight
            aria-hidden="true"
            className="size-5"
            strokeWidth={2.5}
          />
          Запропонувати обмін
        </button>
      </div>
    </dialog>
  );
};
