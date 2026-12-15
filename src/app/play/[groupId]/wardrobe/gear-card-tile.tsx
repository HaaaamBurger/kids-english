"use client";

import { ArrowLeftRight, Check, X } from "lucide-react";
import { useRef, useState } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { PixelSticker } from "@/components/pixel-sticker";
import { cn } from "@/lib/cn";
import { gearSticker, MATERIAL_INFO, type GearItem } from "@/lib/gear-cards";
import { cancelTrade, offerTrade, useGearState } from "@/lib/gear-store";
import type { Student } from "@/lib/teacher-store";
import { GAME_BUTTON_LIME, GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE, GAME_PANEL } from "../../_ui";

type GearCardTileProps = {
  item: GearItem;
  count: number;
  isWorn: boolean;
  studentId: string;
  friends: Student[];
  onToggle: () => void;
};

export const GearCardTile = ({ item, count, isWorn, studentId, friends, onToggle }: GearCardTileProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { offers } = useGearState(studentId);
  const offer = offers.find((candidate) => candidate.itemId === item.id);
  const offeredTo = friends.find((friend) => friend.id === offer?.friendId);
  const isShiny = MATERIAL_INFO[item.material].isShiny;

  return (
    <li className="flex flex-col gap-2">
      <button
        type="button"
        aria-pressed={isWorn}
        onClick={onToggle}
        className={cn(
          "relative flex flex-col items-center gap-2 rounded-[22px] border-[3px] border-b-8 p-4 transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5",
          isWorn ? "border-brand-600 bg-brand-50" : isShiny ? "border-gold-600/50 bg-gold-100" : "border-ink/10 bg-surface-card",
        )}
      >
        {count > 1 && (
          <span className="absolute top-2 right-2 rounded-[10px] bg-ink px-2 py-0.5 font-display text-sm font-bold text-white tabular-nums">
            ×{count}
          </span>
        )}
        {isWorn && (
          <span className="absolute top-2 left-2 flex size-7 items-center justify-center rounded-full bg-brand-600 text-white">
            <Check aria-hidden="true" className="size-4" strokeWidth={3} />
          </span>
        )}
        <PixelSticker sticker={gearSticker(item)} className="size-20" />
        <span className="text-center leading-tight">
          <span lang="en" className="block font-display text-base font-bold text-ink">
            {item.en}
          </span>
          <span className="block text-sm text-ink-muted">{item.name}</span>
        </span>
        <span className="text-sm font-bold text-ink-brand">{isWorn ? "Вдягнено · зняти" : "Вдягнути"}</span>
      </button>

      {count > 1 && !offer && (
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className={cn(GAME_BUTTON_LIME, "py-2 text-base")}
        >
          <ArrowLeftRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Обміняти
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

      {count > 1 && <TradeDialog dialogRef={dialogRef} item={item} studentId={studentId} friends={friends} />}
    </li>
  );
};

type TradeDialogProps = {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  item: GearItem;
  studentId: string;
  friends: Student[];
};

/** Swaps are local for now: the offer is remembered here, and the friends swap for real in class. */
const TradeDialog = ({ dialogRef, item, studentId, friends }: TradeDialogProps) => {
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
      className={cn(GAME_PANEL, "m-auto max-h-[90vh] w-full max-w-lg overflow-y-auto p-0 text-ink backdrop:bg-ink/50")}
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
          <PixelSticker sticker={gearSticker(item)} className="size-16 shrink-0" />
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
          Обери друга, якому запропонуєш обмін. Покажи йому цю картку на уроці — і домовтеся, що він дасть тобі
          натомість 🤝
        </p>

        {friends.length === 0 ? (
          <p className="text-lg font-bold text-ink-muted">У групі поки немає друзів для обміну.</p>
        ) : (
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="sr-only">Кому запропонувати</legend>
            {friends.map((friend) => (
              <label
                key={friend.id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-[18px] border-[3px] p-2 has-focus-visible:shadow-focus",
                  friendId === friend.id ? "border-brand-600 bg-brand-50" : "border-ink/10 bg-surface-card",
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
          className={cn(GAME_BUTTON_PRIMARY, "py-3 text-xl disabled:opacity-50")}
        >
          <ArrowLeftRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Запропонувати обмін
        </button>
      </div>
    </dialog>
  );
};
