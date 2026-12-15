"use client";

import { Bomb, Check, Eye, Timer, Undo2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { KubikMood } from "@/components/kubik-pixel";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import type { GameResult } from "@/lib/teacher-store";
import { GAME_BUTTON_PRIMARY } from "../../../_ui";
import { Hud, KubikSays, NEXT_AFTER_RIGHT_MS, NEXT_AFTER_WRONG_MS, RIGHT_PRAISE, shuffle, SkipButton, type WordItem } from "./games";

type Finish = (result: Omit<GameResult, "gameId">) => void;
type WordGameProps = { items: WordItem[]; rounds: number; onFinish: Finish };

const QUIET_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-5 py-2.5 text-lg font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-50";
const BIG_BUTTON = cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-xl");

const EmptyWords = () => (
  <p className="text-center font-display text-2xl font-bold text-ink">Для гри потрібні слова уроку 🙂</p>
);

/* ───────────── «Збери слово» ───────────── */

/** Single words only: a phrase in letter tiles is too hard to read. */
const isBuildable = (term: string) => /^[a-z'-]{2,12}$/i.test(term.trim());

type Tile = { id: number; letter: string };

const scramble = (term: string): Tile[] => {
  const tiles = [...term.toLowerCase()].map((letter, id) => ({ id, letter }));
  const mixed = shuffle(tiles);
  return mixed.every((tile, index) => tile.id === index) && tiles.length > 1 ? mixed.toReversed() : mixed;
};

/**
 * «Збери слово» / «Почуй і збери»: the translation (or the voice) gives the word, the child taps letter blocks in order.
 * A wrong letter shakes and stays; «Назад» takes the last letter off.
 */
export const BuildWordGame = ({ items, rounds, onFinish, listen = false }: WordGameProps & { listen?: boolean }) => {
  const [words] = useState(() =>
    shuffle(items.filter((item) => isBuildable(item.term) && (listen || item.translation))).slice(0, Math.min(rounds, 8)),
  );
  const [index, setIndex] = useState(0);
  const [tiles, setTiles] = useState(() => scramble(words[0]?.term ?? ""));
  const [placed, setPlaced] = useState<Tile[]>([]);
  const [wrongId, setWrongId] = useState<number | null>(null);
  const [slips, setSlips] = useState<string[]>([]);
  const [isDone, setIsDone] = useState(false);
  const word = words[index];

  useEffect(() => {
    if (!listen || !word) return;
    const timer = window.setTimeout(() => speakEnglish(word.term), 300);
    return () => window.clearTimeout(timer);
  }, [listen, word]);

  if (!word) return <EmptyWords />;

  const target = word.term.toLowerCase();
  const stars = index - slips.filter((term) => words.slice(0, index).some((item) => item.term === term)).length;

  const goNext = () => {
    if (index + 1 >= words.length) {
      onFinish({ correct: words.length - slips.length, total: words.length, mistakes: slips });
      return;
    }
    const nextWord = words[index + 1];
    setIndex(index + 1);
    setTiles(scramble(nextWord?.term ?? ""));
    setPlaced([]);
    setIsDone(false);
  };

  const place = (tile: Tile) => {
    if (isDone) return;
    if (tile.letter !== target[placed.length]) {
      setWrongId(tile.id);
      if (!slips.includes(word.term)) setSlips([...slips, word.term]);
      window.setTimeout(() => setWrongId(null), 450);
      return;
    }
    const nextPlaced = [...placed, tile];
    setPlaced(nextPlaced);
    if (nextPlaced.length < target.length) return;
    setIsDone(true);
    speakEnglish(word.term);
    window.setTimeout(goNext, NEXT_AFTER_RIGHT_MS);
  };

  const takeBack = () => setPlaced(placed.slice(0, -1));

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud current={index + 1} total={words.length} stars={stars} streak={0} />
      <KubikSays mood={isDone ? "happy" : wrongId !== null ? "oops" : "idle"}>
        <p className="text-lg font-bold text-ink-muted">{listen ? "Послухай і збери слово" : "Збери слово"}</p>
        {listen ? (
          <button type="button" onClick={() => speakEnglish(word.term)} className={cn(QUIET_BUTTON, "mt-2")}>
            🔊 Послухати ще раз
          </button>
        ) : (
          <p className="mt-1 font-display text-5xl font-bold text-ink">{word.translation}</p>
        )}
      </KubikSays>

      <ol aria-label="Твоє слово" lang="en" className="flex flex-wrap justify-center gap-2">
        {[...target].map((_, position) => (
          <li
            key={position}
            className={cn(
              "grid size-16 place-items-center rounded-[16px] border-4 border-b-8 font-display text-4xl font-bold",
              placed[position]
                ? isDone
                  ? "border-lime-700/40 bg-lime-300 text-ink"
                  : "border-brand-700/40 bg-brand-100 text-ink"
                : "border-dashed border-line-strong bg-surface-card",
            )}
          >
            {placed[position]?.letter ?? ""}
          </li>
        ))}
      </ol>

      <ul aria-label="Літери" lang="en" className="flex flex-wrap justify-center gap-3">
        {tiles.map((tile) => {
          const isUsed = placed.some((item) => item.id === tile.id);
          return (
            <li key={tile.id}>
              <button
                type="button"
                onClick={() => place(tile)}
                disabled={isUsed || isDone}
                aria-label={`Літера ${tile.letter}`}
                className={cn(
                  "grid size-16 place-items-center rounded-[16px] border-4 border-b-8 font-display text-4xl font-bold transition-transform focus-visible:outline-none focus-visible:shadow-focus",
                  isUsed
                    ? "border-transparent bg-surface-muted text-transparent"
                    : "border-brand-900 bg-brand-600 text-white hover:-translate-y-1 active:translate-y-1",
                  wrongId === tile.id && "animate-[answer-shake_0.45s_ease-in-out_1]",
                )}
              >
                {tile.letter}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex gap-3">
        <button type="button" onClick={takeBack} disabled={placed.length === 0 || isDone} className={QUIET_BUTTON}>
          <Undo2 aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Назад
        </button>
        <SkipButton
          onClick={() => {
            if (!slips.includes(word.term)) setSlips([...slips, word.term]);
            setPlaced([...target].map((letter, id) => ({ id: -1 - id, letter })));
            setIsDone(true);
            speakEnglish(word.term);
            window.setTimeout(goNext, NEXT_AFTER_WRONG_MS);
          }}
          disabled={isDone}
        />
      </div>
    </div>
  );
};

/* ───────────── «Правда чи ні» ───────────── */

type Claim = { item: WordItem; shown: string; isTrue: boolean };

/** Half the cards show the right translation, half another word's. */
const buildClaims = (items: WordItem[], rounds: number): Claim[] => {
  const usable = items.filter((item) => item.translation);
  return shuffle(usable)
    .slice(0, Math.min(rounds, usable.length))
    .map((item, index) => {
      const other = shuffle(usable.filter((candidate) => candidate.translation !== item.translation))[0];
      const isTrue = index % 2 === 0 || !other;
      return { item, shown: isTrue ? item.translation : (other?.translation ?? item.translation), isTrue };
    })
    .toSorted(() => Math.random() - 0.5);
};

/** «Правда чи ні»: "star — зірка?" The child presses ✓ Правда or ✗ Неправда. */
export const TrueFalseGame = ({ items, rounds, onFinish }: WordGameProps) => {
  const [claims] = useState(() => buildClaims(items, rounds));
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const claim = claims[index];

  if (!claim) return <EmptyWords />;

  const isRight = answer === claim.isTrue;
  const mood: KubikMood = answer === null ? "idle" : isRight ? "happy" : "oops";

  const choose = (value: boolean) => {
    if (answer !== null) return;
    setAnswer(value);
    const correct = value === claim.isTrue;
    const nextRight = right + (correct ? 1 : 0);
    const nextMistakes = correct ? mistakes : [...mistakes, claim.item.term];
    setRight(nextRight);
    setMistakes(nextMistakes);
    speakEnglish(claim.item.term);
    window.setTimeout(
      () => {
        if (index + 1 >= claims.length) {
          onFinish({ correct: nextRight, total: claims.length, mistakes: nextMistakes });
          return;
        }
        setIndex(index + 1);
        setAnswer(null);
      },
      correct ? NEXT_AFTER_RIGHT_MS : NEXT_AFTER_WRONG_MS,
    );
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <Hud current={index + 1} total={claims.length} stars={right} streak={0} />
      <KubikSays mood={mood}>
        <p className="text-lg font-bold text-ink-muted">Правда чи ні?</p>
        <p className="mt-2 font-display text-5xl font-bold text-ink">
          <span lang="en">{claim.item.term}</span>
          <span className="text-ink-muted"> — </span>
          {claim.shown}
        </p>
      </KubikSays>
      <div className="grid w-full max-w-2xl grid-cols-2 gap-4">
        {(
          [
            [true, "Правда", Check, "border-lime-700/50 bg-lime-300"],
            [false, "Неправда", X, "border-peach-700/40 bg-peach-100"],
          ] as const
        ).map(([value, label, Icon, tone]) => (
          <button
            key={label}
            type="button"
            onClick={() => choose(value)}
            disabled={answer !== null}
            className={cn(
              "flex min-h-28 items-center justify-center gap-3 rounded-[24px] border-4 border-b-[10px] font-display text-3xl font-bold text-ink transition-[transform,opacity] focus-visible:outline-none focus-visible:shadow-focus",
              tone,
              answer === null && "hover:-translate-y-1 active:translate-y-1",
              answer !== null && value !== claim.isTrue && "opacity-40",
            )}
          >
            <Icon aria-hidden="true" className="size-9" strokeWidth={3} />
            {label}
          </button>
        ))}
      </div>
      <p role="status" className="min-h-9 text-center font-display text-2xl font-bold text-ink">
        {answer === null
          ? ""
          : isRight
            ? (RIGHT_PRAISE[index % RIGHT_PRAISE.length] ?? "Так!")
            : `Ні: ${claim.item.term} — ${claim.item.translation}`}
      </p>
    </div>
  );
};

/* ───────────── «Еліас» ───────────── */

const ALIAS_SECONDS = 60;

/** Seconds left since `startedAt` (null: not started, the full time). */
const useSecondsLeft = (seconds: number, startedAt: number | null) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  if (startedAt === null) return seconds;
  return Math.max(0, seconds - Math.floor((Math.max(now, startedAt) - startedAt) / 1000));
};

/**
 * «Еліас» on the class screen: a child explains the word in English without saying it, the class guesses.
 * One round is a minute; «Вгадали» and «Пропустити» move to the next word, the score counts the guessed ones.
 */
export const AliasGame = ({ items, onFinish }: WordGameProps) => {
  const [deck] = useState(() => shuffle(items));
  const [index, setIndex] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [isWordShown, setIsWordShown] = useState(false);
  const [guessed, setGuessed] = useState<string[]>([]);
  const left = useSecondsLeft(ALIAS_SECONDS, startedAt);
  const isRunning = startedAt !== null;
  const word = deck[index % Math.max(deck.length, 1)];
  const isOver = isRunning && left === 0;

  if (!word) return <EmptyWords />;

  const nextWord = (wasGuessed: boolean) => {
    if (wasGuessed) setGuessed([...guessed, word.term]);
    setIndex(index + 1);
  };

  const startRound = () => {
    setStartedAt(Date.now());
    setIsWordShown(false);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-full max-w-2xl items-center justify-between font-display text-xl font-bold text-ink">
        <span>💬 Поясни слово, не називаючи його</span>
        <span className="rounded-[14px] bg-lime-100 px-3 py-1 tabular-nums">Вгадали: {guessed.length}</span>
      </div>

      {!isRunning || isOver ? (
        <div className="flex w-full max-w-2xl flex-col items-center gap-4 rounded-[28px] bg-gold-100 px-6 py-8 text-center">
          <p className="font-display text-3xl font-bold text-ink">
            {isOver ? `Час вийшов! Вгадали ${guessed.length} ⭐` : "Хто пояснює — виходь до дошки!"}
          </p>
          <p className="text-lg font-bold text-ink-muted">
            Пояснюй англійською: «It is big and green. We put presents under it.» Слово й переклад казати не можна!
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={startRound} className={BIG_BUTTON}>
              <Timer aria-hidden="true" className="size-6" strokeWidth={2.5} />
              {isOver ? "Наступний гравець" : `Старт (${ALIAS_SECONDS} с)`}
            </button>
            {isOver && (
              <button
                type="button"
                onClick={() => onFinish({ correct: guessed.length, total: Math.max(index, guessed.length), mistakes: [] })}
                className={QUIET_BUTTON}
              >
                Завершити гру
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <p
            className={cn(
              "rounded-full px-5 py-1 font-display text-3xl font-bold tabular-nums",
              left <= 10 ? "bg-peach-100 text-peach-700" : "bg-surface-muted text-ink",
            )}
          >
            ⏱ {left}
          </p>
          {isWordShown ? (
            <p lang="en" className="rounded-[28px] bg-brand-600 px-10 py-8 font-display text-6xl font-bold text-white">
              {word.term}
            </p>
          ) : (
            <button type="button" onClick={() => setIsWordShown(true)} className={BIG_BUTTON}>
              <Eye aria-hidden="true" className="size-6" strokeWidth={2.5} />
              Показати слово тому, хто пояснює
            </button>
          )}
          <div className="flex gap-3">
            <button type="button" onClick={() => nextWord(true)} className={cn(BIG_BUTTON, "bg-lime-600")}>
              <Check aria-hidden="true" className="size-6" strokeWidth={3} />
              Вгадали!
            </button>
            <button type="button" onClick={() => nextWord(false)} className={QUIET_BUTTON}>
              Пропустити
            </button>
          </div>
        </>
      )}
    </div>
  );
};

/* ───────────── «Бомба зі словами» ───────────── */

const FUSE_MIN_SECONDS = 20;
const FUSE_SPREAD_SECONDS = 20;
const BOMB_TASKS = [
  "Склади смішне речення з останнім словом 😄",
  "Покажи останнє слово без слів 🐊",
  "Назви три слова з теми за 10 секунд ⚡",
  "Скажи останнє слово по буквах 🔤",
  "Придумай, що ще є в нашій темі 🎄",
];

/**
 * «Бомба зі словами»: the bomb goes round the class; whoever holds it names a word from the topic and passes it on.
 * The fuse burns for a secret 20–40 seconds; whoever has the bomb when it goes off does a mini task.
 */
export const WordBombGame = ({ items, onFinish }: WordGameProps) => {
  const [phase, setPhase] = useState<"ready" | "ticking" | "boom">("ready");
  const [passes, setPasses] = useState(0);
  const [booms, setBooms] = useState(0);
  const [task, setTask] = useState("");
  const fuse = useRef<number | undefined>(undefined);
  const hints = items.slice(0, 12);

  useEffect(() => () => window.clearTimeout(fuse.current), []);

  const light = () => {
    setPhase("ticking");
    setPasses(0);
    const seconds = FUSE_MIN_SECONDS + Math.random() * FUSE_SPREAD_SECONDS;
    fuse.current = window.setTimeout(() => {
      setPhase("boom");
      setBooms((count) => count + 1);
      setTask(BOMB_TASKS[Math.floor(Math.random() * BOMB_TASKS.length)] ?? BOMB_TASKS[0] ?? "");
    }, seconds * 1000);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-center font-display text-2xl font-bold text-ink">
        Назви слово з теми — і передай бомбу далі!
      </p>

      <div
        className={cn(
          "grid size-48 place-items-center rounded-full text-white transition-colors",
          phase === "boom" ? "bg-peach-700" : "bg-ink",
          phase === "ticking" && "motion-safe:animate-[pulse_0.8s_ease-in-out_infinite]",
        )}
      >
        {phase === "boom" ? (
          <span aria-hidden="true" className="text-8xl">💥</span>
        ) : (
          <Bomb aria-hidden="true" className="size-24" strokeWidth={2} />
        )}
      </div>

      {phase === "ready" && (
        <button type="button" onClick={light} className={BIG_BUTTON}>
          🔥 Підпалити ґніт
        </button>
      )}
      {phase === "ticking" && (
        <button type="button" onClick={() => setPasses(passes + 1)} className={BIG_BUTTON}>
          Передати далі 👉 ({passes})
        </button>
      )}
      {phase === "boom" && (
        <div role="status" className="flex flex-col items-center gap-3 rounded-[28px] bg-peach-100 px-8 py-6 text-center">
          <p className="font-display text-4xl font-bold text-ink">БУМ!</p>
          <p className="text-2xl font-bold text-ink">{task}</p>
          <div className="flex gap-3">
            <button type="button" onClick={light} className={BIG_BUTTON}>
              Ще раунд
            </button>
            <button
              type="button"
              onClick={() => onFinish({ correct: booms, total: booms, mistakes: [] })}
              className={QUIET_BUTTON}
            >
              Завершити гру
            </button>
          </div>
        </div>
      )}

      {hints.length > 0 && (
        <details className="w-full max-w-2xl rounded-[20px] bg-surface-muted px-5 py-3">
          <summary className="cursor-pointer font-bold text-ink-muted">Підказка: слова теми</summary>
          <ul lang="en" className="mt-3 flex flex-wrap gap-2">
            {hints.map((item) => (
              <li key={item.term} className="rounded-full bg-surface-card px-3 py-1 font-bold text-ink">
                {item.term}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
};
