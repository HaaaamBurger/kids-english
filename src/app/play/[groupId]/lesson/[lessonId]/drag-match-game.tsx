"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { KubikMood } from "@/components/kubik-pixel";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import type { GameResult } from "@/lib/teacher-store";
import { KubikSays, NEXT_AFTER_RIGHT_MS, RIGHT_PRAISE, shuffle, type WordItem } from "./games";

/** Six pairs fit one screen and stay readable on a projector. */
const MAX_PAIRS = 6;
/** A press that moves less than this is a tap (pick the word), not a drag. */
const DRAG_START_PX = 6;
const WRONG_MESSAGE = "Не той переклад. Спробуй ще!";

type DragMatchGameProps = {
  items: WordItem[];
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

type Drag = { term: string; x: number; y: number; startX: number; startY: number; isMoving: boolean };

/** The translation box under the pointer, if any: boxes carry their word in data-drop-term. */
const dropTermAt = (x: number, y: number) =>
  document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-term]")?.dataset.dropTerm ?? null;

/**
 * «Перетягни до перекладу»: English word blocks on top, Ukrainian translations below. The child drags each word
 * onto its translation (mouse or finger); tapping a word and then a translation works too, also from the keyboard.
 */
export const DragMatchGame = ({ items, onFinish }: DragMatchGameProps) => {
  const [pairs] = useState(() => shuffle(items.filter((item) => item.translation)).slice(0, MAX_PAIRS));
  const [words] = useState(() => shuffle(pairs));
  const [matched, setMatched] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [wrongTerm, setWrongTerm] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [mood, setMood] = useState<KubikMood>("idle");
  const isFinished = useRef(false);

  const tryMatch = (term: string, dropTerm: string) => {
    setPicked(null);
    if (term !== dropTerm) {
      if (!mistakes.includes(term)) setMistakes([...mistakes, term]);
      setWrongTerm(term);
      setMood("oops");
      setMessage(WRONG_MESSAGE);
      return;
    }

    const nextMatched = [...matched, term];
    setMatched(nextMatched);
    setWrongTerm(null);
    setMood("happy");
    setMessage(RIGHT_PRAISE[nextMatched.length % RIGHT_PRAISE.length] ?? "Так!");
    speakEnglish(term);
    if (nextMatched.length === pairs.length && !isFinished.current) {
      isFinished.current = true;
      window.setTimeout(
        () => onFinish({ correct: pairs.length - mistakes.length, total: pairs.length, mistakes }),
        NEXT_AFTER_RIGHT_MS,
      );
    }
  };

  useDragTracking(drag, setDrag, (term, x, y) => {
    const dropTerm = dropTermAt(x, y);
    if (dropTerm) tryMatch(term, dropTerm);
  });

  const startDrag = (term: string, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (matched.includes(term)) return;
    setDrag({ term, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, isMoving: false });
  };

  const pickWord = (term: string) => {
    if (matched.includes(term)) return;
    setWrongTerm(null);
    setPicked(picked === term ? null : term);
    speakEnglish(term);
  };

  if (pairs.length === 0) {
    return <p className="text-center text-xl text-ink-muted">Для гри потрібні слова з перекладом.</p>;
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <KubikSays mood={mood}>
        <p className="font-display text-3xl font-bold text-ink">Перетягни слово до перекладу</p>
        <p className="mt-1 text-lg font-bold text-ink-muted tabular-nums">
          Пар: {matched.length} з {pairs.length}
        </p>
      </KubikSays>

      <ul aria-label="Слова" lang="en" className="flex w-full max-w-4xl flex-wrap justify-center gap-3">
        {words.map((pair) => (
          <li key={pair.term}>
            <WordBlock
              term={pair.term}
              isMatched={matched.includes(pair.term)}
              isPicked={picked === pair.term}
              isDragged={drag?.isMoving === true && drag.term === pair.term}
              isWrong={wrongTerm === pair.term}
              onPointerDown={(event) => startDrag(pair.term, event)}
              onClick={() => pickWord(pair.term)}
            />
          </li>
        ))}
      </ul>

      <ul aria-label="Переклади" className="grid w-full max-w-4xl grid-cols-2 gap-4 md:grid-cols-3">
        {pairs.map((pair) => (
          <li key={pair.term}>
            <TranslationBox
              pair={pair}
              isMatched={matched.includes(pair.term)}
              canDrop={picked !== null || drag?.isMoving === true}
              onClick={() => picked && tryMatch(picked, pair.term)}
            />
          </li>
        ))}
      </ul>

      <p role="status" className="min-h-9 text-center font-display text-2xl font-bold text-ink">
        {message}
      </p>

      {drag?.isMoving && (
        <span
          aria-hidden="true"
          lang="en"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rotate-3 rounded-[18px] border-4 border-b-[8px] border-brand-900 bg-brand-600 px-5 py-3 font-display text-2xl font-bold text-white shadow-[0_12px_24px_rgb(0_0_0/0.25)]"
          style={{ left: drag.x, top: drag.y }}
        >
          {drag.term}
        </span>
      )}
    </div>
  );
};

/**
 * Follows the pointer while a word is held: it becomes a drag once it moves a few pixels, and on release the
 * word is dropped where the pointer is. A short press without moving stays a tap (the button's own click).
 */
const useDragTracking = (
  drag: Drag | null,
  setDrag: (drag: Drag | null) => void,
  onDrop: (term: string, x: number, y: number) => void,
) => {
  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  });

  const isHolding = drag !== null;
  useEffect(() => {
    if (!isHolding) return;

    const move = (event: PointerEvent) => {
      if (!drag) return;
      const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      setDrag({ ...drag, x: event.clientX, y: event.clientY, isMoving: drag.isMoving || distance > DRAG_START_PX });
    };
    const release = (event: PointerEvent) => {
      setDrag(null);
      if (drag?.isMoving) onDropRef.current(drag.term, event.clientX, event.clientY);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [isHolding, drag, setDrag]);
};

type WordBlockProps = {
  term: string;
  isMatched: boolean;
  isPicked: boolean;
  isDragged: boolean;
  isWrong: boolean;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onClick: () => void;
};

const WordBlock = ({ term, isMatched, isPicked, isDragged, isWrong, onPointerDown, onClick }: WordBlockProps) => (
  <button
    type="button"
    onPointerDown={onPointerDown}
    onClick={onClick}
    disabled={isMatched}
    aria-pressed={isPicked}
    className={cn(
      "touch-none rounded-[18px] border-4 border-b-[8px] px-5 py-3 font-display text-2xl font-bold transition-transform select-none focus-visible:outline-none focus-visible:shadow-focus",
      isMatched
        ? "border-transparent bg-surface-muted text-ink-subtle opacity-40"
        : isPicked
          ? "-translate-y-1 border-lime-700/40 bg-lime-300 text-ink"
          : "cursor-grab border-brand-900 bg-brand-600 text-white hover:-translate-y-1 active:cursor-grabbing",
      isDragged && "opacity-30",
      isWrong && "animate-[answer-shake_0.45s_ease-in-out_1]",
    )}
  >
    {term}
  </button>
);

type TranslationBoxProps = {
  pair: WordItem;
  isMatched: boolean;
  canDrop: boolean;
  onClick: () => void;
};

const TranslationBox = ({ pair, isMatched, canDrop, onClick }: TranslationBoxProps) => (
  <button
    type="button"
    data-drop-term={isMatched ? undefined : pair.term}
    onClick={onClick}
    disabled={isMatched || !canDrop}
    className={cn(
      "flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-[22px] border-4 border-dashed px-4 py-3 text-center transition-colors focus-visible:outline-none focus-visible:shadow-focus",
      isMatched
        ? "border-solid border-lime-700/40 bg-lime-300"
        : canDrop
          ? "border-brand-400 bg-brand-50 hover:bg-brand-100"
          : "border-line-strong bg-surface-card",
    )}
  >
    <span className="text-xl font-bold text-ink">{pair.translation}</span>
    {isMatched && (
      <span lang="en" className="rounded-full bg-white px-4 py-1 font-display text-xl font-bold text-ink">
        ✓ {pair.term}
      </span>
    )}
  </button>
);
