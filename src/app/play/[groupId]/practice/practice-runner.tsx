"use client";

import { Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/plural";
import { readStudentSession } from "@/lib/student-session";
import {
  addPractice,
  useIsClient,
  useTeacherState,
  type GameResult,
} from "@/lib/teacher-store";
import {
  kidDictionary,
  OTHER_FOLDER_ID,
  type KidFolder,
} from "@/lib/kid-dictionary";
import { wordProgressFor, type WordProgress } from "@/lib/word-progress";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "../../_ui";
import {
  ChoiceGame,
  MemoryGame,
  type WordItem,
} from "../lesson/[lessonId]/games";
import {
  Bubble,
  GameRibbon,
  RunnerShell,
} from "../lesson/[lessonId]/lesson-runner";

/** Fewer words than this make the quiz too easy, so known words fill the gaps. */
const MIN_WORDS = 4;
const QUIZ_ROUNDS = 8;

type PracticeGame = "memory" | "quiz" | "listen";

const GAME_TITLES: Record<PracticeGame, string> = {
  memory: "🃏 Знайди пару",
  quiz: "❓ Квіз",
  listen: "🎧 Послухай і обери",
};

/** The child's tricky words first, then a few known ones so every question has enough options. */
const pickWords = (words: WordProgress[]): WordItem[] => {
  const learning = words.filter((word) => word.level === "learning");
  const others = words
    .filter((word) => word.level !== "learning")
    .toSorted((a, b) => a.lastSeen.localeCompare(b.lastSeen));
  return [
    ...learning,
    ...others.slice(0, Math.max(0, MIN_WORDS - learning.length)),
  ].map(({ term, translation }) => ({
    term,
    translation,
  }));
};

const gamesFor = (items: WordItem[]): PracticeGame[] =>
  items.filter((item) => item.translation).length >= 2
    ? ["memory", "quiz"]
    : ["listen"];

export const PracticeRunner = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const topicId = useSearchParams().get("topic");
  const { groups, lessons, students, completions, practices } =
    useTeacherState();
  const isClient = useIsClient();
  const [attempt, setAttempt] = useState(0);
  const exit = topicId
    ? {
        href: `/play/${groupId}/topic/${encodeURIComponent(topicId)}`,
        label: "До папки",
      }
    : { href: `/play/${groupId}/me`, label: "До профілю" };

  if (!isClient) return null;

  const student = students.find(
    (item) =>
      item.id === readStudentSession(groupId) && item.groupId === groupId,
  );
  if (!student) {
    return (
      <RunnerShell exit={exit}>
        <p className="text-center font-display text-2xl font-bold text-ink">
          Спершу обери себе у своєму світі 👋
        </p>
      </RunnerShell>
    );
  }

  const words = wordProgressFor(
    lessons,
    completions.filter((item) => item.studentId === student.id),
    practices.filter((item) => item.studentId === student.id),
  );
  const learning = words.filter((word) => word.level === "learning").length;
  const topic = topicId
    ? kidDictionary(
        groups.find((group) => group.id === groupId)?.topics ?? [],
        words,
      ).find((folder) => folder.id === topicId)
    : undefined;
  const items = topic
    ? topic.words.map(({ term, translation }) => ({ term, translation }))
    : pickWords(words);

  return (
    <RunnerShell exit={exit}>
      {(learning === 0 && !topic) || items.length < 2 ? (
        <div className="flex flex-col items-center gap-6 text-center">
          <Bubble mood="happy">
            {topic
              ? "Тут поки замало слів для гри — погортай картки 🃏"
              : "Усі слова вже вивчені! Ти супер 🎉"}
          </Bubble>
          <Link
            href={exit.href}
            className={cn(GAME_BUTTON_PRIMARY, "px-10 py-4 text-2xl")}
          >
            {exit.label}
          </Link>
        </div>
      ) : (
        <Practice
          key={attempt}
          items={items}
          learning={learning}
          topic={topic}
          studentId={student.id}
          groupId={groupId}
          exitHref={exit.href}
          onRestart={() => setAttempt(attempt + 1)}
        />
      )}
    </RunnerShell>
  );
};

type PracticeProps = {
  items: WordItem[];
  learning: number;
  /** Set when the child plays one topic folder instead of their tricky words. */
  topic?: KidFolder;
  studentId: string;
  groupId: string;
  exitHref: string;
  onRestart: () => void;
};

const Practice = ({
  items,
  learning,
  topic,
  studentId,
  groupId,
  exitHref,
  onRestart,
}: PracticeProps) => {
  const [games] = useState(() => gamesFor(items));
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [gameIndex, setGameIndex] = useState(0);
  const [results, setResults] = useState<Omit<GameResult, "gameId">[]>([]);
  const startedAt = useRef(0);

  const finishGame = (result: Omit<GameResult, "gameId">) => {
    const next = [...results, result];
    setResults(next);
    if (gameIndex + 1 < games.length) {
      setGameIndex(gameIndex + 1);
      return;
    }
    addPractice({
      studentId,
      groupId,
      words: items.map((item) => item.term),
      ...(topic && {
        topicId: topic.id,
        translations: Object.fromEntries(
          items.map((item) => [item.term, item.translation]),
        ),
      }),
      mistakes: [...new Set(next.flatMap((item) => item.mistakes))],
      durationMs: Date.now() - startedAt.current,
    });
    setPhase("done");
  };

  if (phase === "intro") {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <Bubble mood="happy">
          {topic
            ? "Грай без помилок — і слова переїдуть у «Знаю» ⭐"
            : `Потренуймо ${learning} ${plural(learning, "слово", "слова", "слів")}, які ти ще плутаєш! Без помилок — і вони переїдуть у «Знаю» ⭐`}
        </Bubble>
        <div>
          <p className="font-display text-lg font-bold tracking-wide text-brand-700 uppercase">
            Тренування
          </p>
          <h1
            lang={topic && topic.id !== OTHER_FOLDER_ID ? "en" : undefined}
            className="font-display text-5xl font-bold text-ink"
          >
            {topic?.title ?? "Мої слова"}
          </h1>
        </div>
        <ul className="flex max-w-2xl flex-wrap justify-center gap-2">
          {items.map((item) => (
            <li
              key={item.term}
              lang="en"
              className="rounded-full border-2 border-b-4 border-peach-700/30 bg-peach-100 px-4 py-1.5 font-display text-lg font-bold text-ink"
            >
              {item.term}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => {
            startedAt.current = Date.now();
            setPhase("play");
          }}
          autoFocus
          className={cn(GAME_BUTTON_PRIMARY, "px-12 py-5 text-3xl")}
        >
          <Play aria-hidden="true" className="size-8 fill-current" />
          Почати!
        </button>
      </div>
    );
  }

  if (phase === "play") {
    const game = games[gameIndex] ?? "quiz";
    return (
      <div className="flex flex-col gap-4">
        <GameRibbon>Тренування · {GAME_TITLES[game]}</GameRibbon>
        {game === "memory" ? (
          <MemoryGame
            key={game}
            items={items}
            rounds={QUIZ_ROUNDS}
            onFinish={finishGame}
          />
        ) : (
          <ChoiceGame
            key={game}
            items={items}
            rounds={QUIZ_ROUNDS}
            mode={game}
            onFinish={finishGame}
          />
        )}
      </div>
    );
  }

  const missed = new Set(results.flatMap((item) => item.mistakes));
  const clean = items.filter((item) => !missed.has(item.term)).length;

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <Bubble mood={missed.size === 0 ? "happy" : "idle"}>
        {missed.size === 0
          ? "Жодної помилки! Слова переїхали в «Знаю» ⭐"
          : `Без помилок: ${clean} з ${items.length}. Ще трішки — і вийде!`}
      </Bubble>
      <div className="flex gap-4">
        <button
          type="button"
          onClick={onRestart}
          className={cn(GAME_BUTTON_WHITE, "px-8 py-4 text-2xl")}
        >
          <RotateCcw aria-hidden="true" className="size-6" strokeWidth={2.5} />
          Ще раз
        </button>
        <Link
          href={exitHref}
          className={cn(GAME_BUTTON_PRIMARY, "px-8 py-4 text-2xl")}
        >
          {topic ? "До папки" : "До моїх слів"}
        </Link>
      </div>
    </div>
  );
};
