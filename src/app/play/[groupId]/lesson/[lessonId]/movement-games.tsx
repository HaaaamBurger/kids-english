"use client";

import { ArrowRight, Eye, Timer, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { KubikPixel } from "@/components/kubik-pixel";
import { Button } from "@/components/ui/button";
import { useStoredPhoto, useWordImage } from "@/components/word-photo";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import type { GameResult } from "@/lib/teacher-store";
import {
  buildQuestions,
  Hud,
  NEXT_AFTER_RIGHT_MS,
  NEXT_AFTER_WRONG_MS,
  RIGHT_PRAISE,
  shuffle,
  type WordItem,
} from "./games";

type Finish = (result: Omit<GameResult, "gameId">) => void;

const DEFAULT_SECONDS = 10;
const TICK_MS = 100;
/** Lava starts low and climbs up to the blocks as the time runs out (share of the scene). */
const LAVA_START = 0.14;
const LAVA_END = 0.46;

/** The word being asked: its photo (when the teacher gave it one), the word and a listen button. */
export const WordPrompt = ({ term, compact = false }: { term: string; compact?: boolean }) => {
  const image = useWordImage(term);
  const photo = useStoredPhoto(image?.photoId);

  return (
    <div className="flex w-full max-w-2xl items-center justify-center gap-5 rounded-[28px] border-[3px] border-b-[8px] border-brand-200 bg-surface-card p-4">
      {photo.status === "ready" ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local blob URL, next/image can't optimise it
        <img
          src={photo.url}
          alt={term}
          lang="en"
          className={cn(
            "shrink-0 rounded-[20px] bg-surface-muted object-cover",
            compact ? "h-28 w-40" : "h-44 w-64",
          )}
        />
      ) : (
        photo.status === "loading" && (
          <span
            aria-hidden="true"
            className={cn(
              "shrink-0 animate-pulse rounded-[20px] bg-surface-muted motion-reduce:animate-none",
              compact ? "h-28 w-40" : "h-44 w-64",
            )}
          />
        )
      )}
      <p lang="en" className="min-w-0 font-display text-5xl font-bold break-words text-ink">
        {term}
      </p>
      <button
        type="button"
        onClick={() => speakEnglish(term)}
        aria-label={`Послухати: ${term}`}
        className="flex size-14 shrink-0 items-center justify-center rounded-full border-[3px] border-b-[6px] border-sky-700/40 bg-sky-100 text-sky-700 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus active:scale-95"
      >
        <Volume2 aria-hidden="true" className="size-7" strokeWidth={2.25} />
      </button>
    </div>
  );
};

/** Says the new word out loud a moment after it appears. */
const useSayOnShow = (term: string | undefined) => {
  useEffect(() => {
    if (!term) return;
    const timer = window.setTimeout(() => speakEnglish(term), 300);
    return () => window.clearTimeout(timer);
  }, [term]);
};

type LavaPick = { kind: "block"; term: string } | { kind: "timeout" };

type BlockState = "idle" | "right" | "wrong" | "reveal" | "faded";

/**
 * "Підлога — лава": the English word (with its photo) is on top, below are block islands
 * with Ukrainian translations over lava. Jump onto the right one before the lava rises.
 * On the class screen the teacher clicks the block the children chose.
 */
export const LavaFloorGame = ({
  items,
  rounds,
  secondsPerAnswer = DEFAULT_SECONDS,
  onFinish,
}: {
  items: WordItem[];
  rounds: number;
  secondsPerAnswer?: number;
  onFinish: Finish;
}) => {
  const usable = items.filter((item) => item.translation);
  const [questions] = useState(() =>
    buildQuestions(usable, Math.min(rounds, Math.max(usable.length, 1) * 2)),
  );
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<LavaPick | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [firstTryRight, setFirstTryRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const finished = useRef(false);
  const question = questions[index];
  const limitMs = Math.max(3, secondsPerAnswer) * 1000;

  useSayOnShow(question?.target.term);

  const settle = (next: LavaPick) => {
    if (!question || pick || finished.current) return;
    setPick(next);
    const right = next.kind === "block" && next.term === question.target.term;
    const nextRight = firstTryRight + (right ? 1 : 0);
    const nextMistakes =
      right || mistakes.includes(question.target.term)
        ? mistakes
        : [...mistakes, question.target.term];
    setFirstTryRight(nextRight);
    setStreak(right ? streak + 1 : 0);
    setMistakes(nextMistakes);
    window.setTimeout(
      () => {
        if (index + 1 >= questions.length) {
          finished.current = true;
          onFinish({ correct: nextRight, total: questions.length, mistakes: nextMistakes });
          return;
        }
        setIndex(index + 1);
        setPick(null);
        setElapsedMs(0);
      },
      right ? NEXT_AFTER_RIGHT_MS : NEXT_AFTER_WRONG_MS + 400,
    );
  };

  // The clock runs only while the children are choosing.
  useEffect(() => {
    if (pick || !question) return;
    const startedAt = Date.now() - elapsedMs;
    const timer = window.setInterval(() => {
      setElapsedMs(Math.min(limitMs, Date.now() - startedAt));
    }, TICK_MS);
    return () => window.clearInterval(timer);
    // elapsedMs is read once when the round starts; re-running every tick would restart the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick, index, limitMs]);

  const timedOut = elapsedMs >= limitMs;
  useEffect(() => {
    if (timedOut && !pick) {
      const timer = window.setTimeout(() => settle({ kind: "timeout" }), 0);
      return () => window.clearTimeout(timer);
    }
    // settle reads the current round; it only has to run when the time is up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timedOut, pick]);

  if (!question) {
    return (
      <p className="text-center font-display text-2xl font-bold text-ink">
        Для лави потрібні слова з перекладом 🙂
      </p>
    );
  }

  const target = question.target.term;
  const secondsLeft = Math.ceil((limitMs - elapsedMs) / 1000);
  const share = pick?.kind === "timeout" ? 1 : elapsedMs / limitMs;
  const lavaHeight = LAVA_START + (LAVA_END - LAVA_START) * share;
  const pickedTerm = pick?.kind === "block" ? pick.term : null;
  const isRight = pickedTerm === target;

  const blockState = (term: string): BlockState => {
    if (!pick) return "idle";
    if (term === target) return isRight ? "right" : "reveal";
    return term === pickedTerm ? "wrong" : "faded";
  };

  const message = !pick
    ? ""
    : isRight
      ? (RIGHT_PRAISE[index % RIGHT_PRAISE.length] ?? "Так!")
      : `${pick.kind === "timeout" ? "Лава піднялася! 🌋" : "Ой, у лаву! 🌋"} ${target} — це «${question.target.translation}»`;

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud current={index + 1} total={questions.length} stars={firstTryRight} streak={streak} />
      <WordPrompt term={target} compact />

      <div className="flex w-full max-w-2xl items-center gap-3">
        <Timer aria-hidden="true" className="size-6 shrink-0 text-peach-700" strokeWidth={2.5} />
        <span
          aria-hidden="true"
          className="h-4 flex-1 overflow-hidden rounded-full border-2 border-peach-700/40 bg-surface-muted"
        >
          <span
            className="block h-full rounded-full bg-lava-400 transition-[width] duration-100 ease-linear motion-reduce:transition-none"
            style={{ width: `${Math.max(0, 100 - share * 100)}%` }}
          />
        </span>
        <p className="w-28 shrink-0 text-right font-display text-xl font-bold text-ink tabular-nums">
          <span className="sr-only">Залишилось секунд: </span>
          {pick ? "—" : `${secondsLeft} с`}
        </p>
      </div>

      <div className="relative h-80 w-full max-w-2xl overflow-hidden rounded-[28px] border-[3px] border-b-[8px] border-peach-700/40 bg-sky-100">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#fdba74_0%,#fb923c_35%,#ea580c_100%)] transition-[height] duration-100 ease-linear motion-reduce:transition-none"
          style={{ height: `${lavaHeight * 100}%` }}
        >
          <span className="absolute inset-x-0 top-0 h-2 animate-pulse bg-gold-100/70 motion-reduce:animate-none" />
        </span>

        <ul className="absolute inset-x-4 top-1/2 grid -translate-y-1/2 grid-cols-2 gap-x-4 gap-y-10 sm:inset-x-6 sm:grid-cols-4 sm:gap-y-4">
          {question.options.map((option) => {
            const state = blockState(option.term);
            const standsHere =
              (state === "right" && isRight) || (state === "wrong" && pickedTerm === option.term);
            return (
              <li key={option.term} className="relative">
                {standsHere && (
                  <KubikPixel
                    mood={state === "right" ? "happy" : "oops"}
                    className={cn(
                      "pointer-events-none absolute -top-14 left-1/2 z-10 size-14 -translate-x-1/2",
                      state === "right" && "animate-[bounce_0.6s_ease-in-out_1] motion-reduce:animate-none",
                    )}
                  />
                )}
                <button
                  type="button"
                  onClick={() => settle({ kind: "block", term: option.term })}
                  disabled={Boolean(pick)}
                  className={cn(
                    "relative flex min-h-20 w-full items-center justify-center overflow-hidden rounded-[16px] border-4 border-b-[10px] px-2 pt-4 pb-2 text-center font-display text-xl font-bold text-ink transition-[transform,opacity] duration-300 focus-visible:outline-none focus-visible:shadow-focus motion-reduce:transition-none",
                    state === "idle" &&
                      "border-[#7a5230]/50 bg-[#f3e3cf] hover:-translate-y-1 active:translate-y-1",
                    state === "faded" && "border-[#7a5230]/40 bg-[#f3e3cf] opacity-50",
                    (state === "right" || state === "reveal") && "border-lime-700/50 bg-lime-300",
                    state === "right" && "scale-105",
                    state === "wrong" &&
                      "translate-y-10 border-ink/20 bg-surface-muted text-ink-muted opacity-70",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 top-0 h-3",
                      state === "wrong" ? "bg-ink/15" : "bg-lime-700/70",
                    )}
                  />
                  {option.translation}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <p role="status" className="min-h-9 text-center font-display text-2xl font-bold text-ink">
        {message}
      </p>
    </div>
  );
};

type Statement = { term: string; translation: string; claimed: string; isTrue: boolean };

/** Half of the statements are true, half are another word's translation, in random order. */
const buildStatements = (items: WordItem[], rounds: number): Statement[] => {
  const usable = items.filter((item) => item.translation);
  if (usable.length < 2) return [];
  const order: WordItem[] = [];
  while (order.length < rounds) order.push(...shuffle(usable));
  const truths = shuffle(Array.from({ length: rounds }, (_, index) => index % 2 === 0));
  return order.slice(0, rounds).map((item, index) => {
    const isTrue = truths[index] ?? true;
    const other = shuffle(usable.filter((candidate) => candidate.translation !== item.translation))[0];
    return {
      term: item.term,
      translation: item.translation,
      claimed: isTrue || !other ? item.translation : other.translation,
      isTrue: isTrue || !other,
    };
  });
};

/**
 * Руханка «Встань — сядь»: the word with its photo and a translation. Right translation —
 * everybody stands up, wrong — everybody sits down. The teacher opens the answer and moves on.
 * A warm-up for the class screen: nothing is scored.
 */
export const StandSitGame = ({
  items,
  rounds,
  onFinish,
}: {
  items: WordItem[];
  rounds: number;
  onFinish: Finish;
}) => {
  const [statements] = useState(() => buildStatements(items, Math.min(rounds, 10)));
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const statement = statements[index];

  useSayOnShow(statement?.term);

  if (!statement) {
    return (
      <p className="text-center font-display text-2xl font-bold text-ink">
        Для руханки потрібно хоча б два слова з перекладом 🙂
      </p>
    );
  }

  const next = () => {
    if (index + 1 >= statements.length) {
      onFinish({ correct: 0, total: 0, mistakes: [] });
      return;
    }
    setIndex(index + 1);
    setShown(false);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-full max-w-2xl flex-wrap items-center justify-center gap-3 font-display text-xl font-bold text-ink">
        <span className="rounded-[14px] border-[3px] border-b-[5px] border-lime-700/40 bg-lime-100 px-4 py-1.5">
          <span aria-hidden="true">🙋 </span>Правильно — встаньте!
        </span>
        <span className="rounded-[14px] border-[3px] border-b-[5px] border-peach-700/40 bg-peach-100 px-4 py-1.5">
          <span aria-hidden="true">🪑 </span>Ні — сядьте!
        </span>
        <span className="ml-auto text-lg text-ink-muted tabular-nums">
          {index + 1} з {statements.length}
        </span>
      </div>

      <WordPrompt term={statement.term} />

      <p className="flex items-center gap-4 font-display text-5xl font-bold text-ink">
        <span aria-hidden="true" className="text-ink-muted">
          =
        </span>
        <span>{statement.claimed}?</span>
      </p>

      <p
        role="status"
        className={cn(
          "min-h-16 rounded-[22px] px-6 py-3 text-center font-display text-3xl font-bold",
          shown &&
            (statement.isTrue
              ? "border-[3px] border-b-[6px] border-lime-700/50 bg-lime-300 text-ink"
              : "border-[3px] border-b-[6px] border-peach-700/40 bg-peach-100 text-ink"),
        )}
      >
        {shown &&
          (statement.isTrue ? (
            <>🙋 Так! Стоїмо!</>
          ) : (
            <>
              🪑 Ні, сідаємо! <span lang="en">{statement.term}</span> — це «{statement.translation}»
            </>
          ))}
      </p>

      {shown ? (
        <Button onClick={next} className="text-2xl">
          {index + 1 >= statements.length ? "Готово" : "Далі"}
          <ArrowRight aria-hidden="true" className="size-6" strokeWidth={2.5} />
        </Button>
      ) : (
        <Button onClick={() => setShown(true)} className="text-2xl">
          <Eye aria-hidden="true" className="size-6" strokeWidth={2.5} />
          Показати відповідь
        </Button>
      )}
    </div>
  );
};

const ACTING_SECONDS = 60;

type CrocodileStep = "secret" | "acting" | "answer";

/**
 * «Крокодил»: one child looks at the word (with its photo) while the others close their eyes,
 * then shows it without words; the class guesses in English. The teacher clicks «Вгадали!»
 * or «Пропустити», and everyone sees the word. A class game: nothing is scored.
 */
export const CrocodileGame = ({
  items,
  rounds,
  onFinish,
}: {
  items: WordItem[];
  rounds: number;
  onFinish: Finish;
}) => {
  const [words] = useState(() => shuffle(items).slice(0, Math.min(rounds, items.length)));
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<CrocodileStep>("secret");
  const [peeking, setPeeking] = useState(false);
  const [guessed, setGuessed] = useState<boolean | null>(null);
  const [guessedCount, setGuessedCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(ACTING_SECONDS);
  const word = words[index];

  useEffect(() => {
    if (step !== "acting") return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setSecondsLeft(Math.max(0, ACTING_SECONDS - Math.floor((Date.now() - startedAt) / 1000)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [step, index]);

  if (!word) {
    return (
      <p className="text-center font-display text-2xl font-bold text-ink">
        Для крокодила потрібні слова уроку 🙂
      </p>
    );
  }

  const finishRound = (wasGuessed: boolean) => {
    setGuessed(wasGuessed);
    if (wasGuessed) setGuessedCount(guessedCount + 1);
    setStep("answer");
    speakEnglish(word.term);
  };

  const next = () => {
    if (index + 1 >= words.length) {
      onFinish({ correct: 0, total: 0, mistakes: [] });
      return;
    }
    setIndex(index + 1);
    setStep("secret");
    setPeeking(false);
    setGuessed(null);
    setSecondsLeft(ACTING_SECONDS);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-full max-w-2xl items-center justify-between gap-3 font-display text-xl font-bold text-ink">
        <span>
          <span aria-hidden="true">🐊 </span>Слово {index + 1} з {words.length}
        </span>
        <span className="rounded-[14px] border-[3px] border-b-[5px] border-lime-700/40 bg-lime-100 px-3 py-1 tabular-nums">
          Вгадали: {guessedCount}
        </span>
      </div>

      {step === "secret" && (
        <>
          <div className="flex w-full max-w-2xl flex-col items-center gap-2 rounded-[28px] border-[3px] border-b-[8px] border-mint-700/40 bg-mint-100 px-6 py-5 text-center">
            <p className="font-display text-3xl font-bold text-ink">
              Хто показує — подивись слово.
            </p>
            <p className="text-lg font-bold text-ink-muted">
              Решта заплющують очі 🙈 Онлайн: вчителька може написати слово дитині в особисті.
            </p>
          </div>
          {peeking ? (
            <WordPrompt term={word.term} />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-52 w-full max-w-2xl items-center justify-center rounded-[28px] border-[3px] border-dashed border-mint-700/40 bg-surface-muted text-7xl"
            >
              🐊
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={() => setPeeking(!peeking)} aria-pressed={peeking}>
              <Eye aria-hidden="true" className="size-5" strokeWidth={2.5} />
              {peeking ? "Сховати слово" : "Показати слово тому, хто показує"}
            </Button>
            <Button
              onClick={() => {
                setPeeking(false);
                setStep("acting");
              }}
            >
              Почали показувати!
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </Button>
          </div>
        </>
      )}

      {step === "acting" && (
        <>
          <div className="flex h-52 w-full max-w-2xl flex-col items-center justify-center gap-2 rounded-[28px] border-[3px] border-b-[8px] border-mint-700/40 bg-mint-100 text-center">
            <p className="font-display text-4xl font-bold text-ink">Показуємо без слів! 🤫</p>
            <p className="text-xl font-bold text-ink-muted">Вгадуйте англійською.</p>
            <p className="font-display text-3xl font-bold text-ink tabular-nums">
              <Timer aria-hidden="true" className="mr-1 inline size-7 align-[-4px]" strokeWidth={2.5} />
              <span className="sr-only">Залишилось секунд: </span>
              {secondsLeft > 0 ? `${secondsLeft} с` : "Час вийшов!"}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => finishRound(true)} className="text-2xl">
              🎉 Вгадали!
            </Button>
            <Button variant="secondary" onClick={() => finishRound(false)} className="text-2xl">
              Пропустити
            </Button>
          </div>
        </>
      )}

      {step === "answer" && (
        <>
          <p role="status" className="font-display text-3xl font-bold text-ink">
            {guessed ? "Так! Молодці! 🎉" : "Це було слово:"}
          </p>
          <WordPrompt term={word.term} />
          {word.translation && (
            <p className="font-display text-3xl font-bold text-ink-muted">{word.translation}</p>
          )}
          <Button onClick={next} className="text-2xl">
            {index + 1 >= words.length ? "Готово" : "Наступне слово"}
            <ArrowRight aria-hidden="true" className="size-6" strokeWidth={2.5} />
          </Button>
        </>
      )}
    </div>
  );
};
