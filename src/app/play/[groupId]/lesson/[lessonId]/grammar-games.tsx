"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import {
  sentenceWords,
  type ChooseItem,
  type GrammarTopic,
  type MistakeItem,
} from "@/lib/grammar-bank";
import type { GameResult } from "@/lib/teacher-store";
import {
  AnswerTile,
  Hud,
  KubikSays,
  NEXT_AFTER_RIGHT_MS,
  NEXT_AFTER_WRONG_MS,
  RIGHT_PRAISE,
  shuffle,
  SkipButton,
  type TileState,
} from "./games";

type Finish = (result: Omit<GameResult, "gameId">) => void;
type GrammarGameProps = {
  topics: GrammarTopic[];
  rounds: number;
  onFinish: Finish;
};

/** Mixes the topics' items, one topic after another, so two topics share the rounds fairly. */
export const pickItems = <T,>(
  topics: GrammarTopic[],
  itemsOf: (topic: GrammarTopic) => T[],
  rounds: number,
) => {
  const decks = topics.map((topic) =>
    shuffle(itemsOf(topic)).map((item) => ({ item, topic })),
  );
  const mixed: { item: T; topic: GrammarTopic }[] = [];
  for (
    let index = 0;
    mixed.length < rounds && decks.some((deck) => deck[index]);
    index += 1
  ) {
    decks.forEach((deck) => {
      const next = deck[index];
      if (next && mixed.length < rounds) mixed.push(next);
    });
  }
  return mixed;
};

/** Every wrong round names its grammar topic once, so the teacher sees what to repeat. */
const useRoundState = (total: number, onFinish: Finish) => {
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);

  const settle = (isRight: boolean, topicTitle: string) => {
    const nextRight = right + (isRight ? 1 : 0);
    const nextMissed =
      isRight || missed.includes(topicTitle) ? missed : [...missed, topicTitle];
    setRight(nextRight);
    setStreak(isRight ? streak + 1 : 0);
    setMissed(nextMissed);
    window.setTimeout(
      () => {
        if (index + 1 >= total) {
          onFinish({ correct: nextRight, total, mistakes: nextMissed });
          return;
        }
        setIndex(index + 1);
      },
      isRight ? NEXT_AFTER_RIGHT_MS : NEXT_AFTER_WRONG_MS + 600,
    );
  };

  return { index, right, streak, settle };
};

const Feedback = ({ text }: { text: string }) => (
  <p
    role="status"
    className="min-h-9 text-center font-display text-2xl font-bold text-ink"
  >
    {text}
  </p>
);

/** "She ___ a book now." → pick is reading / reads / are reading. */
export const ChooseFormGame = ({
  topics,
  rounds,
  onFinish,
}: GrammarGameProps) => {
  const [rows] = useState(() =>
    pickItems(topics, (topic) => topic.choose, rounds).map(
      ({ item, topic }) => ({
        item,
        topic,
        options: shuffle([item.answer, ...item.wrong]),
      }),
    ),
  );
  const { index, right, streak, settle } = useRoundState(rows.length, onFinish);
  const [picked, setPicked] = useState<string | null>(null);
  const row = rows[index];
  if (!row) return null;

  const choose = (option: string) => {
    setPicked(option);
    settle(option === row.item.answer, row.topic.title);
    window.setTimeout(
      () => setPicked(null),
      (option === row.item.answer
        ? NEXT_AFTER_RIGHT_MS
        : NEXT_AFTER_WRONG_MS + 600) - 20,
    );
  };
  const isRight = picked === row.item.answer;
  const tileState = (option: string): TileState => {
    if (!picked) return "idle";
    if (option === row.item.answer) return isRight ? "right" : "reveal";
    return option === picked ? "wrong" : "faded";
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud
        current={index + 1}
        total={rows.length}
        stars={right}
        streak={streak}
      />
      <KubikSays mood={!picked ? "idle" : isRight ? "happy" : "oops"}>
        <p className="text-lg font-bold text-ink-muted">
          Обери правильне слово
        </p>
        <GapSentence item={row.item} filled={picked ? row.item.answer : null} />
      </KubikSays>
      <div className="grid w-full max-w-2xl grid-cols-3 gap-4">
        {row.options.map((option, optionIndex) => (
          <AnswerTile
            key={option}
            index={optionIndex}
            label={option}
            disabled={Boolean(picked)}
            onClick={() => choose(option)}
            state={tileState(option)}
          />
        ))}
      </div>
      <div className="flex w-full max-w-2xl items-center justify-between gap-4">
        <Feedback
          text={
            !picked
              ? ""
              : isRight
                ? (RIGHT_PRAISE[index % RIGHT_PRAISE.length] ?? "Так!")
                : `Правильно: ${row.item.answer}`
          }
        />
        <SkipButton onClick={() => choose("")} disabled={Boolean(picked)} />
      </div>
    </div>
  );
};

export const GapSentence = ({
  item,
  filled,
}: {
  item: ChooseItem;
  filled: string | null;
}) => {
  const [before = "", after = ""] = item.sentence.split("___");
  return (
    <p
      lang="en"
      className="mt-1 font-display text-2xl sm:text-4xl leading-snug font-bold text-ink"
    >
      {before}
      <span
        className={cn(
          "mx-1 inline-block min-w-24 rounded-[10px] border-b-4 px-2",
          filled
            ? "border-lime-700/60 bg-lime-100"
            : "border-brand-600 bg-surface-card",
        )}
      >
        {filled ?? <span className="sr-only">пропуск</span>}
      </span>
      {after}
    </p>
  );
};

type Tile = { id: number; word: string };

/** Word tiles in a random order; tap them into the line to build the sentence. */
export const WordOrderGame = ({
  topics,
  rounds,
  onFinish,
}: GrammarGameProps) => {
  const [rows] = useState(() =>
    pickItems(topics, (topic) => topic.order, rounds).map(({ item, topic }) => {
      const words = sentenceWords(item);
      let tiles = shuffle(words.map((word, id) => ({ id, word })));
      if (
        words.length > 1 &&
        tiles.every((tile, position) => tile.id === position)
      )
        tiles = [...tiles].reverse();
      return { sentence: item, topic, tiles };
    }),
  );
  const { index, right, streak, settle } = useRoundState(rows.length, onFinish);
  const [placed, setPlaced] = useState<Tile[]>([]);
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);
  const row = rows[index];
  if (!row) return null;

  const finishRound = (isRight: boolean) => {
    setVerdict(isRight ? "right" : "wrong");
    settle(isRight, row.topic.title);
    window.setTimeout(
      () => {
        setPlaced([]);
        setVerdict(null);
      },
      (isRight ? NEXT_AFTER_RIGHT_MS : NEXT_AFTER_WRONG_MS + 600) - 20,
    );
  };

  const place = (tile: Tile) => {
    const next = [...placed, tile];
    setPlaced(next);
    if (next.length === row.tiles.length)
      finishRound(next.map((item) => item.word).join(" ") === row.sentence);
  };
  const unplace = (tile: Tile) =>
    setPlaced(placed.filter((item) => item.id !== tile.id));
  const left = row.tiles.filter(
    (tile) => !placed.some((item) => item.id === tile.id),
  );

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud
        current={index + 1}
        total={rows.length}
        stars={right}
        streak={streak}
      />
      <KubikSays
        mood={!verdict ? "idle" : verdict === "right" ? "happy" : "oops"}
      >
        <p className="font-display text-2xl font-bold text-ink">
          Збери речення з кубиків!
        </p>
      </KubikSays>
      <div
        className={cn(
          "flex min-h-20 w-full max-w-3xl flex-wrap items-center gap-2 rounded-[22px] border-[3px] border-dashed p-3",
          verdict === "right"
            ? "border-lime-700/60 bg-lime-100"
            : verdict === "wrong"
              ? "border-pink-700/50 bg-pink-100"
              : "border-brand-300 bg-brand-50",
        )}
      >
        {placed.length === 0 && (
          <span className="px-2 text-lg text-ink-muted">
            Натискай на кубики знизу
          </span>
        )}
        {placed.map((tile) => (
          <WordTile
            key={tile.id}
            word={tile.word}
            disabled={Boolean(verdict)}
            onClick={() => unplace(tile)}
            placed
          />
        ))}
      </div>
      <div className="flex min-h-16 flex-wrap justify-center gap-2">
        {left.map((tile) => (
          <WordTile
            key={tile.id}
            word={tile.word}
            disabled={Boolean(verdict)}
            onClick={() => place(tile)}
          />
        ))}
      </div>
      <div className="flex w-full max-w-3xl items-center justify-between gap-4">
        <Feedback
          text={
            verdict === "right"
              ? (RIGHT_PRAISE[index % RIGHT_PRAISE.length] ?? "Так!")
              : verdict === "wrong"
                ? `Правильно: ${row.sentence}`
                : ""
          }
        />
        <SkipButton
          onClick={() => finishRound(false)}
          disabled={Boolean(verdict)}
        />
      </div>
    </div>
  );
};

const WordTile = ({
  word,
  onClick,
  disabled,
  placed = false,
}: {
  word: string;
  onClick: () => void;
  disabled: boolean;
  placed?: boolean;
}) => (
  <button
    type="button"
    lang="en"
    onClick={onClick}
    disabled={disabled}
    aria-label={placed ? `${word}, прибрати` : word}
    className={cn(
      "rounded-[14px] border-[3px] border-b-[6px] px-4 py-2 font-display text-2xl font-bold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 disabled:hover:translate-y-0",
      placed
        ? "border-brand-700/40 bg-surface-card"
        : "border-sky-700/40 bg-sky-100",
    )}
  >
    {word}
  </button>
);

/** Keeps the end punctuation when the wrong word is swapped for the right one. */
const corrected = (item: MistakeItem) =>
  sentenceWords(item.sentence)
    .map((word, position) =>
      position === item.wrongIndex
        ? item.fix + (word.match(/[.!?,]+$/)?.[0] ?? "")
        : word,
    )
    .join(" ");

/** One word is wrong: find it. */
export const FindMistakeGame = ({
  topics,
  rounds,
  onFinish,
}: GrammarGameProps) => {
  const [rows] = useState(() =>
    pickItems(topics, (topic) => topic.mistakes, rounds),
  );
  const { index, right, streak, settle } = useRoundState(rows.length, onFinish);
  const [picked, setPicked] = useState<number | null>(null);
  const row = rows[index];
  if (!row) return null;

  const words = sentenceWords(row.item.sentence);
  const isRight = picked === row.item.wrongIndex;
  const choose = (position: number) => {
    setPicked(position);
    settle(position === row.item.wrongIndex, row.topic.title);
    window.setTimeout(
      () => setPicked(null),
      (position === row.item.wrongIndex
        ? NEXT_AFTER_RIGHT_MS
        : NEXT_AFTER_WRONG_MS + 600) - 20,
    );
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud
        current={index + 1}
        total={rows.length}
        stars={right}
        streak={streak}
      />
      <KubikSays mood={picked === null ? "idle" : isRight ? "happy" : "oops"}>
        <p className="font-display text-2xl font-bold text-ink">
          Одне слово тут неправильне. Знайди його!
        </p>
      </KubikSays>
      <div className="flex max-w-3xl flex-wrap justify-center gap-2">
        {words.map((word, position) => {
          const isWrongWord = position === row.item.wrongIndex;
          return (
            <button
              key={`${index}-${position}`}
              type="button"
              lang="en"
              disabled={picked !== null}
              onClick={() => choose(position)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[14px] border-[3px] border-b-[6px] px-4 py-2 font-display text-3xl font-bold text-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 disabled:hover:translate-y-0",
                picked === null
                  ? "border-ink/15 bg-surface-card"
                  : isWrongWord
                    ? "border-lime-700/50 bg-lime-300"
                    : position === picked
                      ? "border-pink-700/50 bg-pink-100"
                      : "border-ink/10 bg-surface-card opacity-60",
              )}
            >
              {picked !== null && isWrongWord && (
                <Check aria-hidden="true" className="size-6" strokeWidth={3} />
              )}
              {picked !== null && position === picked && !isWrongWord && (
                <X aria-hidden="true" className="size-6" strokeWidth={3} />
              )}
              {word}
            </button>
          );
        })}
      </div>
      <div className="flex w-full max-w-3xl items-center justify-between gap-4">
        <Feedback
          text={
            picked === null
              ? ""
              : `${isRight ? (RIGHT_PRAISE[index % RIGHT_PRAISE.length] ?? "Так!") : "Ой!"} Правильно: ${corrected(row.item)}`
          }
        />
        <SkipButton onClick={() => choose(-1)} disabled={picked !== null} />
      </div>
    </div>
  );
};
