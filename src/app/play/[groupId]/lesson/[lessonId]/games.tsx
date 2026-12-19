"use client";

import { Check, SkipForward, Undo2, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { KubikPixel, type KubikMood } from "@/components/kubik-pixel";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import { creditLine, useStoredPhoto, useWordImage } from "@/components/word-photo";
import type { GameResult } from "@/lib/teacher-store";

export type WordItem = { term: string; translation: string };

const OPTIONS_PER_QUESTION = 4;
export const NEXT_AFTER_RIGHT_MS = 1100;
export const NEXT_AFTER_WRONG_MS = 1800;
const FLIP_BACK_MS = 900;
const MAX_PAIRS = 6;

export const shuffle = <T,>(items: T[]) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap] as T, copy[index] as T];
  }
  return copy;
};

/** Questions cycle through the words; each has the right word plus a few others as options. */
export const buildQuestions = (items: WordItem[], rounds: number) => {
  const order: WordItem[] = [];
  while (order.length < rounds && items.length > 0)
    order.push(...shuffle(items));
  return order.slice(0, rounds).map((target) => ({
    target,
    options: shuffle([
      target,
      ...lookAlikes(target, items, OPTIONS_PER_QUESTION - 1),
    ]),
  }));
};

const wordCount = (text: string) => text.trim().split(/\s+/).length;

/**
 * Wrong options that look like the right one: a phrase gets other phrases, a word gets words,
 * so "iron your T-shirt" can't be spotted just because it's the only long answer.
 */
const lookAlikes = (target: WordItem, items: WordItem[], count: number) =>
  shuffle(items.filter((item) => item.term !== target.term))
    .map((item) => ({
      item,
      distance:
        Math.abs(wordCount(item.term) - wordCount(target.term)) * 10 +
        Math.abs(item.term.length - target.term.length) / 4,
    }))
    .toSorted((a, b) => a.distance - b.distance)
    .slice(0, count)
    .map(({ item }) => item);

type GameProps = {
  items: WordItem[];
  rounds: number;
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

/** Picked instead of an answer when the child skips a question. */
const SKIPPED = "__skipped__";

/** "I don't know this one": moves on, shows the answer, counts as not right the first time. */
export const SkipButton = ({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="inline-flex items-center gap-2 rounded-[14px] border-[3px] border-b-[5px] border-ink/15 bg-surface-card px-4 py-2 font-display text-lg font-bold text-ink-muted transition-transform hover:-translate-y-0.5 hover:text-ink focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 disabled:invisible"
  >
    Пропустити
    <SkipForward aria-hidden="true" className="size-5" strokeWidth={2.5} />
  </button>
);

export const RIGHT_PRAISE = [
  "Так! 🎉",
  "Супер! ⭐",
  "Чудово! 🙌",
  "Молодець! 💪",
  "Yes! 🚀",
];

/** Kubik with a speech bubble: he asks the question and reacts to the answer. */
export const KubikSays = ({
  mood,
  children,
}: {
  mood: KubikMood;
  children: ReactNode;
}) => (
  <div className="flex w-full max-w-2xl items-end gap-3 sm:gap-4">
    <KubikPixel
      mood={mood}
      className={cn(
        "size-14 shrink-0 sm:size-24",
        mood === "happy" && "animate-[bounce_0.6s_ease-in-out_1]",
      )}
    />
    <div className="relative mb-6 min-w-0 flex-1 rounded-[24px] border-[3px] border-b-[6px] border-brand-200 bg-brand-50 px-3 py-3 sm:px-6 sm:py-4 text-center">
      <span
        aria-hidden="true"
        className="absolute bottom-5 -left-3 size-5 rotate-45 border-b-[3px] border-l-[3px] border-brand-200 bg-brand-50"
      />
      {children}
    </div>
  </div>
);

/** Round track, stars and the current streak, like a game's top bar. */
export const Hud = ({
  current,
  total,
  stars,
  streak,
}: {
  current: number;
  total: number;
  stars: number;
  streak: number;
}) => (
  <div className="flex w-full max-w-2xl items-center gap-4">
    <ol
      className="flex flex-1 gap-1.5"
      aria-label={`Питання ${current} з ${total}`}
    >
      {Array.from({ length: total }, (_, index) => (
        <li
          key={index}
          aria-hidden="true"
          className={cn(
            "h-4 flex-1 rounded-[5px] border-b-[3px]",
            index < current - 1
              ? "border-lime-700/50 bg-lime-300"
              : index === current - 1
                ? "border-brand-900 bg-brand-600"
                : "border-ink/10 bg-surface-disabled",
          )}
        />
      ))}
    </ol>
    <p className="flex items-center gap-1 rounded-[14px] border-[3px] border-b-[5px] border-gold-700/40 bg-gold-100 px-3 py-1 font-display text-xl font-bold text-gold-800 tabular-nums">
      <span aria-hidden="true">⭐</span>
      <span className="sr-only">Зірок:</span> {stars}
    </p>
    {streak >= 2 && (
      <p
        key={streak}
        className="animate-[bounce_0.6s_ease-in-out_1] rounded-[14px] border-[3px] border-b-[5px] border-peach-700/40 bg-peach-100 px-3 py-1 font-display text-xl font-bold text-peach-700"
      >
        <span aria-hidden="true">🔥</span> ×{streak}
        <span className="sr-only"> правильно поспіль</span>
      </p>
    )}
  </div>
);

/** Each answer has its own colour and shape, so children can also say "the blue diamond". */
const TILE_STYLES = [
  { tile: "border-sky-700/40 bg-sky-100", badge: "bg-sky-700", shape: "◆" },
  {
    tile: "border-peach-700/40 bg-peach-100",
    badge: "bg-peach-700",
    shape: "●",
  },
  { tile: "border-pink-700/40 bg-pink-100", badge: "bg-pink-700", shape: "▲" },
  { tile: "border-mint-700/40 bg-mint-100", badge: "bg-mint-700", shape: "■" },
] as const;

const CONFETTI_COLORS = [
  "#facc15",
  "#84cc16",
  "#60a5fa",
  "#f9a8d4",
  "#a78bfa",
  "#fb923c",
];

const confettiStyle = (
  index: number,
): CSSProperties & Record<`--${string}`, string> => {
  const angle = (index / 12) * Math.PI * 2;
  return {
    "--dx": `${Math.round(Math.cos(angle) * 140)}px`,
    "--dy": `${Math.round(Math.sin(angle) * 90)}px`,
    "--turn": `${index * 47}deg`,
    backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  };
};

export type TileState = "idle" | "right" | "wrong" | "reveal" | "faded";

export const AnswerTile = ({
  label,
  index,
  state,
  disabled,
  onClick,
}: {
  label: string;
  index: number;
  state: TileState;
  disabled: boolean;
  onClick: () => void;
}) => {
  const style = TILE_STYLES[index % TILE_STYLES.length] ?? TILE_STYLES[0];
  const done = state === "right" || state === "reveal";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative flex min-h-24 items-center gap-4 rounded-[22px] border-4 border-b-[10px] px-4 py-4 text-left font-display text-2xl font-bold text-ink transition-[transform,opacity,background-color] focus-visible:outline-none focus-visible:shadow-focus",
        state === "idle" &&
          cn(
            style.tile,
            "hover:-translate-y-1 active:translate-y-1 active:border-b-4",
          ),
        state === "faded" && cn(style.tile, "opacity-40"),
        done && "border-lime-700/50 bg-lime-300",
        state === "right" && "scale-105",
        state === "wrong" &&
          "animate-[answer-shake_0.45s_ease-in-out_1] border-ink/20 bg-surface-muted text-ink-muted",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-[14px] text-2xl text-white",
          done
            ? "bg-lime-700"
            : state === "wrong"
              ? "bg-ink-muted"
              : style.badge,
        )}
      >
        {done ? (
          <Check className="size-7" strokeWidth={3.5} />
        ) : state === "wrong" ? (
          <X className="size-7" strokeWidth={3.5} />
        ) : (
          style.shape
        )}
      </span>
      <span lang="en">{label}</span>
      {state === "right" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <span className="absolute -top-4 right-4 animate-[score-pop_1s_ease-out_forwards] rounded-full bg-gold-700 px-3 py-0.5 text-lg text-white">
            +1 ⭐
          </span>
          {Array.from({ length: 12 }, (_, piece) => (
            <span
              key={piece}
              style={confettiStyle(piece)}
              className="absolute top-1/2 left-1/2 size-3 animate-[confetti-burst_0.8s_ease-out_forwards] rounded-[2px]"
            />
          ))}
        </span>
      )}
    </button>
  );
};

type ChoiceGameProps = GameProps & { mode: "quiz" | "listen" };

/** Quiz (see the Ukrainian word, pick the English one) and Listen-and-choose (hear it, pick it). */
export const ChoiceGame = ({
  items,
  rounds,
  onFinish,
  mode,
}: ChoiceGameProps) => {
  const usable =
    mode === "quiz" ? items.filter((item) => item.translation) : items;
  const [questions] = useState(() =>
    buildQuestions(usable, Math.min(rounds, Math.max(usable.length, 1) * 2)),
  );
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  // Only the first try at each question counts: going back to answer again changes no stars.
  const [firstTries, setFirstTries] = useState<Record<number, boolean>>({});
  const [streak, setStreak] = useState(0);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const nextTimer = useRef<number | undefined>(undefined);
  const question = questions[index];
  const firstTryRight = Object.values(firstTries).filter(Boolean).length;

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  useEffect(() => {
    if (mode !== "listen" || !question) return;
    const timer = window.setTimeout(
      () => speakEnglish(question.target.term),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [mode, question]);

  if (!question) return null;
  const isRight = picked === question.target.term;
  const mood: KubikMood = !picked ? "idle" : isRight ? "happy" : "oops";

  const choose = (term: string) => {
    if (picked) return;
    setPicked(term);
    const right = term === question.target.term;
    const nextFirstTries = index in firstTries ? firstTries : { ...firstTries, [index]: right };
    const nextRight = Object.values(nextFirstTries).filter(Boolean).length;
    const nextMistakes =
      right || mistakes.includes(question.target.term)
        ? mistakes
        : [...mistakes, question.target.term];
    setFirstTries(nextFirstTries);
    setStreak(right ? streak + 1 : 0);
    setMistakes(nextMistakes);
    nextTimer.current = window.setTimeout(
      () => {
        if (index + 1 >= questions.length) {
          onFinish({
            correct: nextRight,
            total: questions.length,
            mistakes: nextMistakes,
          });
          return;
        }
        setIndex(index + 1);
        setPicked(null);
      },
      right ? NEXT_AFTER_RIGHT_MS : NEXT_AFTER_WRONG_MS,
    );
  };

  /** Tapped by mistake: back to the question before (or this one again) to answer it once more. */
  const goBack = () => {
    window.clearTimeout(nextTimer.current);
    setPicked(null);
    if (!picked) setIndex(Math.max(index - 1, 0));
  };

  const tileState = (term: string): TileState => {
    if (!picked) return "idle";
    if (term === question.target.term) return isRight ? "right" : "reveal";
    return term === picked ? "wrong" : "faded";
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud
        current={index + 1}
        total={questions.length}
        stars={firstTryRight}
        streak={streak}
      />
      <KubikSays mood={mood}>
        {mode === "quiz" ? (
          <>
            <p className="text-lg font-bold text-ink-muted">
              Як це англійською?
            </p>
            <p className="mt-1 font-display text-5xl font-bold text-ink">
              {question.target.translation}
            </p>
          </>
        ) : (
          <div className="flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => speakEnglish(question.target.term)}
              aria-label="Послухати ще раз"
              className="flex size-24 shrink-0 items-center justify-center rounded-full border-[3px] border-b-8 border-sky-700/40 bg-sky-100 text-sky-700 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus active:scale-95"
            >
              <Volume2
                aria-hidden="true"
                className="size-12"
                strokeWidth={2.25}
              />
            </button>
            <p className="font-display text-3xl font-bold text-ink">
              Послухай і обери!
            </p>
          </div>
        )}
      </KubikSays>
      <div className="grid w-full max-w-2xl grid-cols-2 gap-4">
        {question.options.map((option, optionIndex) => (
          <AnswerTile
            key={option.term}
            index={optionIndex}
            label={option.term}
            disabled={Boolean(picked)}
            onClick={() => choose(option.term)}
            state={tileState(option.term)}
          />
        ))}
      </div>
      <div className="flex min-h-12 w-full max-w-2xl items-center justify-between gap-4">
        <p role="status" className="font-display text-2xl font-bold text-ink">
          {!picked
            ? ""
            : isRight
              ? (RIGHT_PRAISE[index % RIGHT_PRAISE.length] ?? "Так!")
              : picked === SKIPPED
                ? `Пропущено. Це слово: ${question.target.term}`
                : `Майже! Правильно: ${question.target.term}`}
        </p>
        <div className="flex shrink-0 gap-2">
          {(index > 0 || picked) && <BackButton onClick={goBack} again={Boolean(picked)} />}
          <SkipButton
            onClick={() => choose(SKIPPED)}
            disabled={Boolean(picked)}
          />
        </div>
      </div>
    </div>
  );
};

/** «Назад»: before answering it goes to the question before; right after answering it opens this one again. */
export const BackButton = ({ onClick, again }: { onClick: () => void; again: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex items-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-4 py-2 text-base font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
  >
    <Undo2 aria-hidden="true" className="size-5" strokeWidth={2.5} />
    {again ? "Ще раз" : "Назад"}
  </button>
);

type MemoryCard = {
  id: string;
  pairKey: string;
  label: string;
  lang: "en" | "uk";
};

/** Find the pair: flip two cards, an English word and its translation. */
export const MemoryGame = ({ items, onFinish }: GameProps) => {
  const pairs = items.filter((item) => item.translation).slice(0, MAX_PAIRS);
  const [cards] = useState<MemoryCard[]>(() =>
    shuffle(
      pairs.flatMap((pair) => [
        {
          id: `${pair.term}-en`,
          pairKey: pair.term,
          label: pair.term,
          lang: "en" as const,
        },
        {
          id: `${pair.term}-uk`,
          pairKey: pair.term,
          label: pair.translation,
          lang: "uk" as const,
        },
      ]),
    ),
  );
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [mood, setMood] = useState<KubikMood>("idle");

  const flip = (card: MemoryCard) => {
    if (
      open.length === 2 ||
      open.includes(card.id) ||
      matched.includes(card.pairKey)
    )
      return;
    if (card.lang === "en") speakEnglish(card.label);
    const nextOpen = [...open, card.id];
    setOpen(nextOpen);
    if (nextOpen.length < 2) return;

    const [first, second] = nextOpen.map((id) =>
      cards.find((item) => item.id === id),
    );
    if (
      first &&
      second &&
      first.pairKey === second.pairKey &&
      first.lang !== second.lang
    ) {
      const nextMatched = [...matched, first.pairKey];
      setMatched(nextMatched);
      setOpen([]);
      setMood("happy");
      setMessage(
        RIGHT_PRAISE[nextMatched.length % RIGHT_PRAISE.length] ?? "Так!",
      );
      if (nextMatched.length === pairs.length) {
        window.setTimeout(
          () =>
            onFinish({
              correct: pairs.length - mistakes.length,
              total: pairs.length,
              mistakes,
            }),
          NEXT_AFTER_RIGHT_MS,
        );
      }
      return;
    }
    const missedKey = first?.pairKey;
    if (missedKey && !mistakes.includes(missedKey))
      setMistakes([...mistakes, missedKey]);
    setMood("oops");
    setMessage("Не пара. Спробуй ще!");
    window.setTimeout(() => setOpen([]), FLIP_BACK_MS);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <KubikSays mood={mood}>
        <p className="font-display text-3xl font-bold text-ink">
          Знайди пари: слово і переклад
        </p>
        <p className="mt-1 text-lg font-bold text-ink-muted tabular-nums">
          Пар знайдено: {matched.length} з {pairs.length}
        </p>
      </KubikSays>
      <div className="grid w-full max-w-3xl grid-cols-4 gap-4">
        {cards.map((card) => {
          const isOpen =
            open.includes(card.id) || matched.includes(card.pairKey);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => flip(card)}
              aria-label={isOpen ? card.label : "Закрита картка"}
              aria-pressed={isOpen}
              className={cn(
                "flex aspect-[4/3] items-center justify-center rounded-[22px] border-4 border-b-[10px] p-2 text-center font-display text-xl font-bold transition-[transform,background-color] focus-visible:outline-none focus-visible:shadow-focus",
                matched.includes(card.pairKey)
                  ? "border-lime-700/40 bg-lime-300 text-ink"
                  : isOpen
                    ? "border-brand-200 bg-surface-card text-ink"
                    : "border-brand-900 bg-brand-600 text-3xl text-white hover:-translate-y-1 active:translate-y-1 active:border-b-4",
              )}
            >
              {isOpen ? card.label : "?"}
            </button>
          );
        })}
      </div>
      <p
        role="status"
        className="min-h-9 text-center font-display text-2xl font-bold text-ink"
      >
        {message}
      </p>
    </div>
  );
};

/**
 * Flashcards, Quizlet style: the English word on the front, the translation on the back.
 * "Ще вчу" puts the card back at the end of the deck until the child knows every word.
 * It's a self-check, so it counts no stars; words marked "Ще вчу" go to the child's practice list.
 */
export const FlashcardsGame = ({ items, onFinish }: GameProps) => {
  const [deck, setDeck] = useState(() => shuffle(items));
  const [flipped, setFlipped] = useState(false);
  const [stillLearning, setStillLearning] = useState<string[]>([]);
  const known = items.length - deck.length;
  const card = deck[0];
  // Hooks run before the early return below; an empty term just has no photo.
  const image = useWordImage(card?.term ?? "");
  const photo = useStoredPhoto(image?.photoId);
  const hasPhoto = photo.status !== "missing";

  if (!card) return null;

  const answer = (knowsIt: boolean) => {
    const rest = deck.slice(1);
    const nextDeck = knowsIt ? rest : [...rest, card];
    const nextLearning =
      knowsIt || stillLearning.includes(card.term)
        ? stillLearning
        : [...stillLearning, card.term];
    setStillLearning(nextLearning);
    setFlipped(false);
    if (nextDeck.length === 0) {
      onFinish({ correct: 0, total: 0, mistakes: nextLearning });
      return;
    }
    setDeck(nextDeck);
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex w-full max-w-xl items-center gap-3">
        <span
          aria-hidden="true"
          className="h-4 flex-1 overflow-hidden rounded-full border-2 border-lime-700/40 bg-surface-muted"
        >
          <span
            className="block h-full rounded-full bg-lime-300 transition-[width]"
            style={{ width: `${Math.round((known / items.length) * 100)}%` }}
          />
        </span>
        <p
          role="status"
          className="shrink-0 font-display text-lg font-bold text-ink tabular-nums"
        >
          ⭐ Знаю {known} з {items.length}
        </p>
      </div>

      <div className="relative w-full max-w-xl [perspective:1200px]">
        <button
          type="button"
          onClick={() => setFlipped(!flipped)}
          // The name comes from the visible side; the other side is hidden from screen readers.
          className={cn(
            "relative block w-full rounded-[32px] transition-transform",
            "duration-500 [transform-style:preserve-3d] focus-visible:outline-none focus-visible:shadow-focus motion-reduce:transition-none",
            hasPhoto ? "h-[28rem]" : "h-72",
          )}
          style={{ transform: flipped ? "rotateY(180deg)" : "none" }}
        >
          <span
            aria-hidden={flipped}
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[32px] border-[3px] border-b-[10px] border-brand-700/40 bg-surface-card [backface-visibility:hidden]",
              hasPhoto && "justify-start gap-2 p-4 pb-3",
            )}
          >
            {photo.status === "ready" ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local blob URL, next/image can't optimise it
              <img
                src={photo.url}
                alt={card.term}
                lang="en"
                className="min-h-0 w-full flex-1 rounded-[22px] bg-surface-muted object-cover"
              />
            ) : (
              photo.status === "loading" && (
                <span
                  aria-hidden="true"
                  className="block min-h-0 w-full flex-1 animate-pulse rounded-[22px] bg-surface-muted motion-reduce:animate-none"
                />
              )
            )}
            <span
              lang="en"
              className={cn(
                "px-6 font-display font-bold text-ink",
                hasPhoto ? "text-5xl leading-tight" : "text-6xl",
              )}
            >
              {card.term}
            </span>
            <span className="text-base font-bold text-ink-muted">
              Натисни, щоб перевернути
            </span>
          </span>
          <span
            aria-hidden={!flipped}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[32px] border-[3px] border-b-[10px] border-lime-700/40 bg-lime-100 [backface-visibility:hidden] [transform:rotateY(180deg)]"
          >
            <span className="px-6 font-display text-5xl font-bold text-ink">
              {card.translation || "—"}
            </span>
            <span lang="en" className="text-lg font-bold text-ink-muted">
              {card.term}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => speakEnglish(card.term)}
          aria-label={`Послухати: ${card.term}`}
          className="absolute top-4 right-4 z-10 flex size-14 items-center justify-center rounded-full border-[3px] border-b-[6px] border-sky-700/40 bg-sky-100 text-sky-700 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus active:scale-95"
        >
          <Volume2 aria-hidden="true" className="size-7" strokeWidth={2.25} />
        </button>
        {image?.credit && photo.status === "ready" && (
          <p className="mt-2 truncate text-center text-xs font-semibold text-ink-muted">
            {creditLine(image.credit)}
          </p>
        )}
      </div>

      <div className="grid w-full max-w-xl grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => answer(false)}
          className="flex items-center justify-center gap-2 rounded-[22px] border-[3px] border-b-8 border-peach-700/40 bg-peach-100 px-6 py-4 font-display text-2xl font-bold text-ink transition-transform hover:brightness-105 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1"
        >
          <span aria-hidden="true">🌱</span> Ще вчу
        </button>
        <button
          type="button"
          onClick={() => answer(true)}
          className="flex items-center justify-center gap-2 rounded-[22px] border-[3px] border-b-8 border-lime-700/50 bg-lime-300 px-6 py-4 font-display text-2xl font-bold text-ink transition-transform hover:brightness-105 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1"
        >
          <span aria-hidden="true">⭐</span> Знаю
        </button>
      </div>
    </div>
  );
};
