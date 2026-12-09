"use client";

import {
  ArrowLeft,
  ArrowRight,
  Gamepad2,
  GraduationCap,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { WorldBackdrop } from "@/components/world-backdrop";
import { useWordImage, WordPhoto } from "@/components/word-photo";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/plural";
import {
  KID_LEVELS,
  kidDictionary,
  OTHER_FOLDER_ID,
  type KidFolder,
  type KidWord,
} from "@/lib/kid-dictionary";
import { speakEnglish } from "@/lib/speak";
import { readStudentSession } from "@/lib/student-session";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";
import { wordProgressFor } from "@/lib/word-progress";
import {
  GAME_BUTTON_LIME,
  GAME_BUTTON_PRIMARY,
  GAME_BUTTON_WHITE,
  GAME_PANEL,
} from "../../../_ui";
import { Bubble, RunnerShell } from "../../lesson/[lessonId]/lesson-runner";

/** One folder of «Мій словник»: the words as big cards, and «Вчити» with flip cards and a game. */
export const TopicCards = () => {
  const { groupId, topicId } = useParams<{
    groupId: string;
    topicId: string;
  }>();
  const { groups, lessons, students, completions, practices } =
    useTeacherState();
  const isClient = useIsClient();
  const searchParams = useSearchParams();
  const exit = { href: `/play/${groupId}/me`, label: "Мій словник" };

  if (!isClient) return null;

  const group = groups.find((item) => item.id === groupId);
  const student = students.find(
    (item) =>
      item.id === readStudentSession(groupId) && item.groupId === groupId,
  );
  const folder =
    group && student
      ? kidDictionary(
          group.topics ?? [],
          wordProgressFor(
            lessons,
            completions.filter((item) => item.studentId === student.id),
            practices.filter((item) => item.studentId === student.id),
          ),
        ).find((item) => item.id === decodeURIComponent(topicId))
      : undefined;

  if (!folder || folder.words.length === 0) {
    return (
      <RunnerShell exit={exit}>
        <div className="flex flex-col items-center gap-6 text-center">
          <Bubble mood="idle">Цієї папки вже немає 🙈</Bubble>
          <Link
            href={exit.href}
            className={cn(GAME_BUTTON_PRIMARY, "px-10 py-4 text-2xl")}
          >
            {exit.label}
          </Link>
        </div>
      </RunnerShell>
    );
  }

  const folderHref = `/play/${groupId}/topic/${encodeURIComponent(folder.id)}`;
  if (searchParams.get("learn") === "1") {
    return (
      <RunnerShell exit={{ href: folderHref, label: "Словник" }}>
        <LearnView groupId={groupId} folder={folder} />
      </RunnerShell>
    );
  }
  return (
    <main className="min-h-screen p-6 pb-32">
      <WorldBackdrop />
      <Link
        href={exit.href}
        className={cn(GAME_BUTTON_WHITE, "mb-6 w-max px-5 py-2.5 text-lg")}
      >
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
        {exit.label}
      </Link>
      <WordsView folder={folder} learnHref={`${folderHref}?learn=1`} />
    </main>
  );
};

const pluralWords = (count: number) => plural(count, "слово", "слова", "слів");

const knownCount = (folder: KidFolder) =>
  folder.words.filter(
    (word) => word.level === "know" || word.level === "master",
  ).length;

const FolderTitle = ({ folder }: { folder: KidFolder }) => (
  <div className="min-w-0">
    <h1
      lang={folder.id === OTHER_FOLDER_ID ? undefined : "en"}
      className="font-display text-4xl font-bold text-ink text-balance"
    >
      📁 {folder.title}
    </h1>
    <p className="mt-1 font-display text-lg font-bold text-ink-muted tabular-nums">
      {folder.words.length} {pluralWords(folder.words.length)} · знаю{" "}
      {knownCount(folder)}
    </p>
  </div>
);

/** «Словник»: a calm page with every word as a big card (tap to hear it) and one «Вчити» button. */
const WordsView = ({
  folder,
  learnHref,
}: {
  folder: KidFolder;
  learnHref: string;
}) => (
  <div
    className={cn(
      GAME_PANEL,
      "mx-auto flex w-full max-w-5xl flex-col gap-6 p-6",
    )}
  >
    <header className="flex flex-wrap items-end justify-between gap-4">
      <FolderTitle folder={folder} />
      <Link
        href={learnHref}
        className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-xl")}
      >
        <GraduationCap
          aria-hidden="true"
          className="size-6"
          strokeWidth={2.5}
        />
        Вчити
      </Link>
    </header>
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {folder.words.map((word) => (
        <li key={word.term}>
          <WordTile word={word} />
        </li>
      ))}
    </ul>
  </div>
);

/** «Вчити», inside the game console: flip the cards one by one, then the game. */
const LearnView = ({
  groupId,
  folder,
}: {
  groupId: string;
  folder: KidFolder;
}) => (
  <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6">
    <FolderTitle folder={folder} />
    <CardDeck words={folder.words} />
    <div className="flex w-full max-w-xl flex-col items-center gap-3 rounded-[28px] bg-lime-100 p-5 text-center">
      <p className="font-display text-xl font-bold text-ink">
        Погортав картки? Тепер зіграй!
      </p>
      <Link
        href={`/play/${groupId}/practice?topic=${encodeURIComponent(folder.id)}`}
        className={cn(GAME_BUTTON_LIME, "px-8 py-3 text-xl")}
      >
        <Gamepad2 aria-hidden="true" className="size-6" strokeWidth={2.5} />
        Грати
      </Link>
    </div>
  </div>
);

/** One word of the folder: its photo, the word big, the translation under it; a tap reads it aloud. */
const WordTile = ({ word }: { word: KidWord }) => {
  const image = useWordImage(word.term);
  return (
    <button
      type="button"
      onClick={() => speakEnglish(word.term)}
      className="flex h-full w-full flex-col overflow-hidden rounded-[24px] border-[3px] border-b-[6px] border-brand-200 bg-surface-card text-left transition-transform focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5"
    >
      <WordPhoto image={image} alt="" className="aspect-video w-full" />
      <span className="flex flex-1 items-start gap-2 p-4">
        <span className="min-w-0 flex-1">
          <span
            lang="en"
            className="block font-display text-xl leading-tight font-bold text-ink break-words hyphens-auto"
          >
            {word.term}
          </span>
          {word.translation && (
            <span className="mt-1 block text-base font-semibold text-ink-muted break-words">
              {word.translation}
            </span>
          )}
        </span>
        <Volume2
          aria-hidden="true"
          className="mt-1 size-6 shrink-0 text-sky-700"
          strokeWidth={2.5}
        />
        <span className="sr-only">Послухати</span>
      </span>
    </button>
  );
};

const CardDeck = ({ words }: { words: KidWord[] }) => {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const word = words[Math.min(index, words.length - 1)];
  if (!word) return null;

  const go = (step: number) => {
    setIndex((index + step + words.length) % words.length);
    setFlipped(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4">
      <FlipCard
        key={word.term}
        word={word}
        flipped={flipped}
        onFlip={() => setFlipped(!flipped)}
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Попереднє слово"
          className={cn(GAME_BUTTON_WHITE, "size-16 p-0")}
        >
          <ArrowLeft aria-hidden="true" className="size-7" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={() => speakEnglish(word.term)}
          aria-label={`Послухати: ${word.term}`}
          className={cn(GAME_BUTTON_WHITE, "size-16 p-0")}
        >
          <Volume2
            aria-hidden="true"
            className="size-7 text-sky-700"
            strokeWidth={2.5}
          />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Наступне слово"
          className={cn(GAME_BUTTON_WHITE, "size-16 p-0")}
        >
          <ArrowRight aria-hidden="true" className="size-7" strokeWidth={2.5} />
        </button>
      </div>
      <p
        aria-live="polite"
        className="font-display text-xl font-bold text-ink-muted tabular-nums"
      >
        {index + 1} / {words.length}
      </p>
    </div>
  );
};

type FlipCardProps = { word: KidWord; flipped: boolean; onFlip: () => void };

/** Word (and its photo) on the front, the translation on the back. */
const FlipCard = ({ word, flipped, onFlip }: FlipCardProps) => {
  const image = useWordImage(word.term);
  const level = KID_LEVELS.find((item) => item.level === word.level);
  return (
    <button
      type="button"
      onClick={onFlip}
      className="relative flex min-h-72 w-full flex-col items-center justify-center gap-4 rounded-[28px] border-[3px] border-b-[8px] border-brand-200 bg-surface-card p-6 transition-transform focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5"
    >
      {level && (
        <span
          className={cn(
            "absolute top-3 left-3 rounded-full border-2 px-2.5 py-0.5 text-sm font-bold text-ink",
            level.chip,
          )}
        >
          <span aria-hidden="true">{level.icon}</span> {level.title}
        </span>
      )}
      {flipped ? (
        <span className="font-display text-5xl font-bold text-ink-brand text-balance">
          {word.translation || "—"}
        </span>
      ) : (
        <>
          <WordPhoto
            image={image}
            alt=""
            className="h-40 w-full max-w-xs rounded-[18px]"
          />
          <span
            lang="en"
            className="font-display text-5xl font-bold text-ink text-balance"
          >
            {word.term}
          </span>
        </>
      )}
      <span className="text-sm font-bold text-ink-muted">
        <span aria-hidden="true">{flipped ? "↺ " : "↻ "}</span>
        {flipped ? "слово" : "переклад"}
      </span>
    </button>
  );
};
