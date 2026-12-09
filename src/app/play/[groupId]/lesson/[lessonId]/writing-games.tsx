"use client";

import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import { sentenceWords } from "@/lib/grammar-bank";
import type { GameResult } from "@/lib/teacher-store";
import {
  Hud,
  KubikSays,
  NEXT_AFTER_RIGHT_MS,
  NEXT_AFTER_WRONG_MS,
  RIGHT_PRAISE,
  shuffle,
  SkipButton,
  type WordItem,
} from "./games";

type Finish = (result: Omit<GameResult, "gameId">) => void;

/** Children type freely: case, extra spaces, end punctuation and curly apostrophes don't matter. */
export const normalizeAnswer = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[.,!?;:]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Time to read the right answer after a mistake: typing takes longer than a tap. */
const WRONG_PAUSE_MS = NEXT_AFTER_WRONG_MS + 1400;

type Verdict = { right: boolean; typed: string } | null;

/** One round of typing: shared by both games. */
const useTypingRounds = (total: number, onFinish: Finish) => {
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<Verdict>(null);

  const settle = (isRight: boolean, typed: string, mistakeKey: string) => {
    const nextRight = right + (isRight ? 1 : 0);
    const nextMissed =
      isRight || missed.includes(mistakeKey) ? missed : [...missed, mistakeKey];
    setVerdict({ right: isRight, typed });
    setRight(nextRight);
    setStreak(isRight ? streak + 1 : 0);
    setMissed(nextMissed);
    window.setTimeout(
      () => {
        if (index + 1 >= total) {
          onFinish({ correct: nextRight, total, mistakes: nextMissed });
          return;
        }
        setVerdict(null);
        setIndex(index + 1);
      },
      isRight ? NEXT_AFTER_RIGHT_MS : WRONG_PAUSE_MS,
    );
  };

  return { index, right, streak, verdict, settle };
};

type AnswerFormProps = {
  roundKey: number;
  answer: string;
  verdict: Verdict;
  onCheck: (typed: string) => void;
  placeholder: string;
};

/** The text box with "Перевірити": Enter works too; after checking it shows what was right. */
const AnswerForm = ({
  roundKey,
  answer,
  verdict,
  onCheck,
  placeholder,
}: AnswerFormProps) => {
  const [typed, setTyped] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!typed.trim() || verdict) return;
    onCheck(typed);
  };

  return (
    <form
      key={roundKey}
      onSubmit={submit}
      className="flex w-full max-w-2xl flex-col gap-3"
    >
      <div className="flex gap-3">
        <input
          aria-label="Твоя відповідь англійською"
          lang="en"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          readOnly={Boolean(verdict)}
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={placeholder}
          className={cn(
            "min-w-0 flex-1 rounded-[18px] border-[3px] border-b-[6px] bg-surface-card px-5 py-3 font-display text-3xl font-bold text-ink placeholder:text-ink-subtle focus:outline-none focus-visible:shadow-focus",
            !verdict && "border-brand-300",
            verdict?.right && "border-lime-700/60 bg-lime-100",
            verdict && !verdict.right && "border-pink-700/50 bg-pink-100",
          )}
        />
        <button
          type="submit"
          disabled={!typed.trim() || Boolean(verdict)}
          className="inline-flex shrink-0 items-center gap-2 rounded-[18px] border-[3px] border-b-8 border-brand-900 bg-brand-600 px-6 font-display text-2xl font-bold text-white transition-transform focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1 disabled:opacity-50"
        >
          <Check aria-hidden="true" className="size-6" strokeWidth={3} />
          Перевірити
        </button>
      </div>
      <p
        role="status"
        className="min-h-9 font-display text-2xl font-bold text-ink"
      >
        {!verdict
          ? ""
          : verdict.right
            ? (RIGHT_PRAISE[roundKey % RIGHT_PRAISE.length] ?? "Так!")
            : verdict.typed
              ? `Майже! Правильно: ${answer}`
              : `Пропущено. Правильно: ${answer}`}
      </p>
    </form>
  );
};

/** Letter boxes as a hint: "kitchen" → 7 boxes, a space stays a gap. */
const LetterHint = ({ word }: { word: string }) => (
  <p
    aria-label={`${word.replace(/\s/g, "").length} літер`}
    className="mt-3 flex flex-wrap justify-center gap-1.5"
  >
    {[...word].map((letter, position) =>
      letter === " " ? (
        <span key={position} aria-hidden="true" className="w-3" />
      ) : (
        <span
          key={position}
          aria-hidden="true"
          className="h-2 w-6 rounded-full bg-brand-300"
        />
      ),
    )}
  </p>
);

/** See the Ukrainian word, type the English one yourself. */
export const WriteWordGame = ({
  items,
  rounds,
  onFinish,
}: {
  items: WordItem[];
  rounds: number;
  onFinish: Finish;
}) => {
  const [words] = useState(() =>
    shuffle(items.filter((item) => item.translation)).slice(0, rounds),
  );
  const { index, right, streak, verdict, settle } = useTypingRounds(
    words.length,
    onFinish,
  );
  const word = words[index];
  if (!word) return null;

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud
        current={index + 1}
        total={words.length}
        stars={right}
        streak={streak}
      />
      <KubikSays mood={!verdict ? "idle" : verdict.right ? "happy" : "oops"}>
        <p className="text-lg font-bold text-ink-muted">Напиши англійською</p>
        <p className="mt-1 font-display text-5xl font-bold text-ink">
          {word.translation}
        </p>
        <LetterHint word={word.term} />
      </KubikSays>
      <AnswerForm
        key={index}
        roundKey={index}
        answer={word.term}
        verdict={verdict}
        placeholder="Пиши тут…"
        onCheck={(typed) =>
          settle(
            normalizeAnswer(typed) === normalizeAnswer(word.term),
            typed,
            word.term,
          )
        }
      />
      <div className="flex w-full max-w-2xl justify-end">
        <SkipButton
          onClick={() => settle(false, "", word.term)}
          disabled={Boolean(verdict)}
        />
      </div>
    </div>
  );
};

export type SentenceItem = { sentence: string; topic: string };

/** "I" stays capital; every other word is shown small, so the first word isn't given away. */
const chipOf = (word: string) => {
  const bare = word.replace(/[.,!?;:]+$/g, "");
  return bare === "I" || bare.startsWith("I'") ? bare : bare.toLowerCase();
};

/** Scattered words "there · an · apple · is": the child types the whole sentence in the right order. */
export const WriteSentenceGame = ({
  sentences,
  rounds,
  onFinish,
}: {
  sentences: SentenceItem[];
  rounds: number;
  onFinish: Finish;
}) => {
  const [rows] = useState(() =>
    shuffle(sentences)
      .slice(0, rounds)
      .map((item) => {
        const chips = sentenceWords(item.sentence).map(chipOf);
        let mixed = shuffle(chips);
        if (chips.length > 1 && mixed.join(" ") === chips.join(" "))
          mixed = [...mixed].reverse();
        return { ...item, chips: mixed };
      }),
  );
  const { index, right, streak, verdict, settle } = useTypingRounds(
    rows.length,
    onFinish,
  );
  const row = rows[index];
  if (!row) return null;

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud
        current={index + 1}
        total={rows.length}
        stars={right}
        streak={streak}
      />
      <KubikSays mood={!verdict ? "idle" : verdict.right ? "happy" : "oops"}>
        <p className="text-lg font-bold text-ink-muted">
          Напиши речення в правильному порядку
        </p>
        <ul lang="en" className="mt-3 flex flex-wrap justify-center gap-2">
          {row.chips.map((chip, position) => (
            <li
              key={`${chip}-${position}`}
              className="rounded-[12px] border-[3px] border-b-[5px] border-sky-700/40 bg-sky-100 px-3 py-1 font-display text-2xl font-bold text-ink"
            >
              {chip}
            </li>
          ))}
        </ul>
      </KubikSays>
      <AnswerForm
        key={index}
        roundKey={index}
        answer={row.sentence}
        verdict={verdict}
        placeholder="Пиши речення тут…"
        onCheck={(typed) =>
          settle(
            normalizeAnswer(typed) === normalizeAnswer(row.sentence),
            typed,
            row.topic,
          )
        }
      />
      <div className="flex w-full max-w-2xl justify-end">
        <SkipButton
          onClick={() => settle(false, "", row.topic)}
          disabled={Boolean(verdict)}
        />
      </div>
    </div>
  );
};
