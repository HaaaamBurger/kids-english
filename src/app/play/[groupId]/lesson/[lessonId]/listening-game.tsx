"use client";

import { useState } from "react";
import { ListeningPlayer } from "@/components/listening-player";
import { useStoredPhoto, useWordImage } from "@/components/word-photo";
import { cn } from "@/lib/cn";
import {
  aroundGap,
  gapWordOf,
  isCompleteListeningItem,
  type LessonListening,
  type ListeningItem,
} from "@/lib/listening";
import type { GameResult } from "@/lib/teacher-store";
import { emojiForWord } from "@/lib/word-emoji";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "../../../_ui";
import { shuffle } from "./games";

type ListeningGameProps = {
  listening: LessonListening;
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

type BankWord = { id: string; word: string };
type Phase = "fill" | "retry" | "done";

/** Listen, then put each word under its picture. The first check counts; mistakes can be fixed once. */
export const ListeningGame = ({ listening, onFinish }: ListeningGameProps) => {
  const items = listening.items.filter(isCompleteListeningItem);
  const [bank] = useState<BankWord[]>(() =>
    shuffle(items.map((item) => ({ id: item.id, word: gapWordOf(item.sentence) }))),
  );
  /** Item id → id of the bank word put there. */
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");
  const [phase, setPhase] = useState<Phase>("fill");
  const [missed, setMissed] = useState<string[]>([]);
  const [isTextShown, setIsTextShown] = useState(false);

  const wordOf = (itemId: string) => bank.find((entry) => entry.id === placed[itemId])?.word;
  const isRight = (item: ListeningItem) => wordOf(item.id) === gapWordOf(item.sentence);
  const used = new Set(Object.values(placed));
  const isFull = items.every((item) => placed[item.id]);

  const put = (entry: BankWord) => {
    const target = placed[activeId] ? items.find((item) => !placed[item.id])?.id : activeId;
    if (!target) return;
    const next = { ...placed, [target]: entry.id };
    setPlaced(next);
    setActiveId(items.find((item) => !next[item.id])?.id ?? target);
  };

  const takeOut = (itemId: string) => {
    setPlaced(Object.fromEntries(Object.entries(placed).filter(([id]) => id !== itemId)));
    setActiveId(itemId);
  };

  const check = () => {
    const wrong = items.filter((item) => !isRight(item));
    if (phase === "fill") setMissed(wrong.map((item) => gapWordOf(item.sentence)));
    if (phase === "retry" || wrong.length === 0) {
      setPhase("done");
      return;
    }
    const wrongIds = new Set(wrong.map((item) => item.id));
    setPlaced(Object.fromEntries(Object.entries(placed).filter(([id]) => !wrongIds.has(id))));
    setActiveId(wrong[0]?.id ?? "");
    setPhase("retry");
  };

  const isLocked = (item: ListeningItem) => phase === "done" || (phase === "retry" && isRight(item));
  const firstTryRight = items.length - missed.length;

  return (
    <div className="flex flex-col items-center gap-5">
      <h2 lang="en" className="font-display text-3xl font-bold text-ink">
        {listening.title || "Listen!"}
      </h2>
      <div className="w-full max-w-3xl">
        <ListeningPlayer listening={listening} />
      </div>

      <p role="status" className="text-center font-display text-xl font-bold text-ink-muted">
        {phase === "fill" && "Послухай і постав слова під картинки"}
        {phase === "retry" && "Майже! Послухай ще раз і виправ 💪"}
        {phase === "done" && `З першого разу правильно: ⭐ ${firstTryRight} з ${items.length}`}
      </p>

      {phase !== "done" && (
        <ul aria-label="Слова" className="sticky top-0 z-10 flex min-h-12 w-full flex-wrap justify-center gap-2 bg-surface-card py-2 sm:min-h-16 sm:gap-3">
          {bank
            .filter((entry) => !used.has(entry.id))
            .map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  lang="en"
                  onClick={() => put(entry)}
                  className="rounded-[16px] border-[3px] border-b-[7px] border-sky-700/40 bg-sky-100 px-3 py-1 font-display text-lg sm:px-5 sm:py-2 sm:text-2xl font-bold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5"
                >
                  {entry.word}
                </button>
              </li>
            ))}
        </ul>
      )}

      <ol className="flex w-full flex-wrap justify-center gap-4">
        {items.map((item) => (
          <li key={item.id} className="w-full sm:w-[calc(33.333%-0.75rem)] sm:min-w-64">
            <PictureSentence
              item={item}
              word={phase === "done" ? gapWordOf(item.sentence) : wordOf(item.id)}
              isActive={phase !== "done" && item.id === activeId}
              isLocked={isLocked(item)}
              isCorrected={phase === "done" && !isRight(item)}
              onPick={() => (placed[item.id] ? takeOut(item.id) : setActiveId(item.id))}
            />
          </li>
        ))}
      </ol>

      {phase === "done" ? (
        <div className="flex w-full flex-col items-center gap-4">
          {isTextShown && (
            <p
              lang="en"
              className="w-full max-w-3xl rounded-[24px] bg-brand-50 px-6 py-4 text-xl leading-relaxed whitespace-pre-line text-ink"
            >
              {listening.script}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            {listening.script && !isTextShown && (
              <button
                type="button"
                onClick={() => setIsTextShown(true)}
                className={cn(GAME_BUTTON_WHITE, "px-6 py-3 text-xl")}
              >
                📜 Показати текст
              </button>
            )}
            <button
              type="button"
              onClick={() => onFinish({ correct: firstTryRight, total: items.length, mistakes: missed })}
              className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-xl")}
            >
              Далі
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={check}
          disabled={!isFull}
          className={cn(GAME_BUTTON_PRIMARY, "px-10 py-3 text-2xl disabled:opacity-40")}
        >
          Перевірити
        </button>
      )}
    </div>
  );
};

type PictureSentenceProps = {
  item: ListeningItem;
  word: string | undefined;
  isActive: boolean;
  isLocked: boolean;
  /** The answer shown here is not the child's. */
  isCorrected: boolean;
  onPick: () => void;
};

const PictureSentence = ({ item, word, isActive, isLocked, isCorrected, onPick }: PictureSentenceProps) => {
  const [before, after] = aroundGap(item.sentence);
  return (
    <button
      type="button"
      onClick={onPick}
      disabled={isLocked}
      className={cn(
        "flex h-full w-full flex-col items-center gap-3 rounded-[24px] border-[3px] border-b-8 p-4 text-center transition-colors focus-visible:outline-none focus-visible:shadow-focus",
        isCorrected
          ? "border-peach-700/40 bg-peach-100"
          : isLocked
            ? "border-lime-700/40 bg-lime-100"
            : isActive
              ? "border-brand-600 bg-brand-50"
              : "border-ink/15 bg-surface-card",
      )}
    >
      <ItemPicture item={item} />
      <span lang="en" className="font-display text-xl leading-snug font-bold text-ink">
        {before}
        <span
          className={cn(
            "mx-0.5 inline-block min-w-20 rounded-[10px] border-b-4 px-2",
            word ? "border-brand-600 bg-surface-card" : "border-brand-300 bg-brand-100",
          )}
        >
          {word ?? <span className="sr-only">пропуск</span>}
          {!word && " "}
        </span>
        {after}
      </span>
    </button>
  );
};

/** The lesson's own picture, else the photo on the word's card, else an emoji. */
export const ItemPicture = ({ item }: { item: ListeningItem }) => {
  const word = gapWordOf(item.sentence);
  const photo = useStoredPhoto(useWordImage(word)?.photoId);
  const source = item.picture ?? (!item.emoji && photo.status === "ready" ? photo.url : null);

  return source ? (
    // eslint-disable-next-line @next/next/no-img-element -- a data or blob address, nothing for the optimizer
    <img src={source} alt="" className="h-28 w-full rounded-[16px] object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className="flex h-28 w-full items-center justify-center rounded-[16px] bg-surface-muted text-6xl"
    >
      {item.emoji ?? emojiForWord(word) ?? "🎧"}
    </span>
  );
};
