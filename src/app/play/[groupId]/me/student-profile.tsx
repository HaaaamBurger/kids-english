"use client";

import { ArrowLeft, ChevronRight, Pencil, Play, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { KubikPixel } from "@/components/kubik-pixel";
import { LegendaryCollectionSection } from "@/components/legendary-card";
import { PixelSticker } from "@/components/pixel-sticker";
import { WorldBackdrop } from "@/components/world-backdrop";
import { STUDENT_AVATAR_PRESETS } from "@/lib/catalog/avatars";
import { cn } from "@/lib/cn";
import { dayMonthFormatter, daysUntil, relativeDue } from "@/lib/due-date";
import { canStillEarnLegendary } from "@/lib/legendaries";
import { plural } from "@/lib/plural";
import {
  findSticker,
  isPassed,
  levelFor,
  ownedTreasureIds,
  STICKERS,
  TASKS_PER_LEVEL,
} from "@/lib/stickers";
import { readStudentSession } from "@/lib/student-session";
import { grammarWeakSpots, teacherNotesFor } from "@/lib/student-stats";
import { GRAMMAR_TOPICS } from "@/lib/grammar-bank";
import { MeetingLink } from "@/components/meeting-link";
import {
  updateStudent,
  useIsClient,
  useTeacherState,
  type Lesson,
  type LessonCompletion,
  type Student,
} from "@/lib/teacher-store";
import { wordProgressFor, type WordProgress } from "@/lib/word-progress";
import {
  KidLevelCounts,
  KidProgressBar,
} from "@/components/kid-word-progress";
import {
  kidDictionary,
  OTHER_FOLDER_ID,
  type KidFolder,
} from "@/lib/kid-dictionary";
import { GAME_BUTTON_LIME, GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE, GAME_PANEL } from "../../_ui";

/** The homework to do next: not passed yet, still on time, the closest deadline first. */
const nextHomeworkFor = (
  lessons: Lesson[],
  groupId: string,
  passed: LessonCompletion[],
) =>
  lessons
    .filter(
      (lesson) =>
        lesson.groupId === groupId &&
        lesson.kind === "homework" &&
        !passed.some((completion) => completion.lessonId === lesson.id) &&
        (!lesson.dueDate || daysUntil(lesson.dueDate) >= 0),
    )
    .toSorted((a, b) =>
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
    )[0];

export const StudentProfile = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const {
    groups,
    students,
    lessons,
    completions,
    practices,
    legendaries,
    feedback,
  } = useTeacherState();
  const isClient = useIsClient();
  const heroDialogRef = useRef<HTMLDialogElement>(null);

  if (!isClient) return null;

  const group = groups.find((item) => item.id === groupId);
  const student = students.find(
    (item) =>
      item.id === readStudentSession(groupId) && item.groupId === groupId,
  );

  if (!group || !student) {
    return (
      <Screen groupId={groupId}>
        <div className={cn(GAME_PANEL, "mx-auto max-w-lg p-8 text-center")}>
          <h1 className="font-display text-3xl font-bold text-ink">
            Спершу обери себе 👋
          </h1>
        </div>
      </Screen>
    );
  }

  const mine = completions
    .filter((completion) => completion.studentId === student.id)
    .toSorted((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  const words = wordProgressFor(
    lessons,
    mine,
    practices.filter((practice) => practice.studentId === student.id),
  );
  const passed = mine.filter(isPassed);
  const owned = ownedTreasureIds(passed);
  const { level, progress } = levelFor(passed.length);
  const legendaryIds = new Set(
    legendaries
      .filter((award) => award.studentId === student.id)
      .map((award) => award.legendaryId),
  );
  const knownWords = words.filter((word) => word.level !== "learning").length;
  const nextHomework = nextHomeworkFor(lessons, group.id, passed);
  const triedNext = nextHomework
    ? mine.some((completion) => completion.lessonId === nextHomework.id)
    : false;

  return (
    <Screen groupId={groupId}>
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[340px_1fr] items-start gap-6">
        <div className="flex flex-col gap-6">
          <section
            aria-labelledby="hero-name"
            className={cn(
              GAME_PANEL,
              "flex flex-col items-center gap-3 p-6 text-center",
            )}
          >
            <GroupAvatar avatar={student.avatar} size="xl" />
            <h1
              id="hero-name"
              className="font-display text-3xl font-bold text-ink"
            >
              {student.name}
            </h1>
            <span className="rounded-[12px] border-2 border-b-4 border-brand-900 bg-brand-600 px-3 py-1 font-display text-lg font-bold text-white">
              Рівень {level}
            </span>
            <div className="flex flex-col items-center gap-1.5">
              <span
                role="img"
                aria-label={`До рівня ${level + 1}: ${progress} з ${TASKS_PER_LEVEL}`}
                className="flex gap-1.5"
              >
                {Array.from({ length: TASKS_PER_LEVEL }, (_, index) => (
                  <span
                    key={index}
                    className={cn(
                      "size-7 rounded-[7px] border-2 border-b-4",
                      index < progress
                        ? "border-lime-700/60 bg-lime-300"
                        : "border-ink/15 bg-surface-muted",
                    )}
                  />
                ))}
              </span>
              <p className="text-sm font-bold text-ink-muted">
                Ще {TASKS_PER_LEVEL - progress}{" "}
                {TASKS_PER_LEVEL - progress === 1 ? "острівець" : "острівці"} до
                рівня {level + 1}
              </p>
            </div>
            <button
              type="button"
              onClick={() => heroDialogRef.current?.showModal()}
              className={cn(GAME_BUTTON_WHITE, "mt-1 px-5 py-2.5 text-base")}
            >
              <Pencil aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Змінити героя
            </button>
            <Link
              href={`/play/${student.groupId}/wardrobe`}
              className={cn(GAME_BUTTON_LIME, "px-5 py-2.5 text-base")}
            >
              <KubikPixel mood="happy" className="size-6" />
              Персонаж
            </Link>
          </section>

          <ul className="grid grid-cols-3 gap-3">
            <Stat
              value={passed.length}
              label={plural(
                passed.length,
                "острівець",
                "острівці",
                "острівців",
              )}
            />
            <Stat
              value={owned.size}
              label={plural(owned.size, "скарб", "скарби", "скарбів")}
            />
            <Stat
              value={knownWords}
              label={`${plural(knownWords, "слово", "слова", "слів")} знаю`}
            />
          </ul>

          <MeetingLink url={group.meetingUrl} className="w-full" />

          <NextHomework
            groupId={group.id}
            lesson={nextHomework}
            tried={triedNext}
          />

          <WeakSpots
            grammar={grammarWeakSpots(
              mine,
              GRAMMAR_TOPICS.map((topic) => topic.title),
            ).slice(0, 4)}
            words={words
              .filter((word) => word.level === "learning")
              .toSorted((a, b) => b.wrong - a.wrong)
              .slice(0, 5)}
            practiceHref={`/play/${group.id}/practice`}
          />

          <TeacherNotes
            notes={teacherNotesFor(student.id, feedback, lessons).slice(0, 3)}
          />
        </div>

        <div className="flex flex-col gap-6">
          <MyDictionary
            groupId={group.id}
            folders={kidDictionary(group.topics ?? [], words)}
          />

          <div className={cn(GAME_PANEL, "p-6")}>
            <LegendaryCollectionSection
              ownedIds={legendaryIds}
              headingId="profile-legendaries"
            />
          </div>

          <section
            aria-labelledby="treasures-heading"
            className={cn(GAME_PANEL, "p-6")}
          >
            <h2
              id="treasures-heading"
              className="font-display text-2xl font-bold text-ink"
            >
              Мої скарби{" "}
              <span className="text-ink-muted tabular-nums">
                {owned.size} / {STICKERS.length}
              </span>
            </h2>
            {owned.size === 0 ? (
              <Empty>Перший скарб чекає на першому острівці!</Empty>
            ) : (
              <ul className="mt-4 flex flex-wrap gap-3">
                {STICKERS.filter((sticker) => owned.has(sticker.id)).map(
                  (sticker) => (
                    <li
                      key={sticker.id}
                      className="flex w-28 flex-col items-center gap-1 rounded-[18px] border-[3px] border-b-[6px] border-lime-700/40 bg-lime-100 p-2 text-center"
                    >
                      <PixelSticker sticker={sticker} className="size-14" />
                      <span
                        lang="en"
                        className="font-display text-xs font-bold text-ink"
                      >
                        {sticker.en}
                      </span>
                    </li>
                  ),
                )}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="islands-heading"
            className={cn(GAME_PANEL, "p-6")}
          >
            <h2
              id="islands-heading"
              className="font-display text-2xl font-bold text-ink"
            >
              Пройдені острівці
            </h2>
            {passed.length === 0 ? (
              <Empty>Поки жодного. Повертайся у світ і тисни «Грати!»</Empty>
            ) : (
              <ul className="mt-4 flex flex-col gap-2">
                {passed.map((completion) => {
                  const lesson = lessons.find(
                    (item) => item.id === completion.lessonId,
                  );
                  const treasure = findSticker(completion.stickerId);
                  const right = completion.results.reduce(
                    (sum, result) => sum + result.correct,
                    0,
                  );
                  const total = completion.results.reduce(
                    (sum, result) => sum + result.total,
                    0,
                  );
                  return (
                    <li
                      key={completion.id}
                      className="flex items-center gap-3 rounded-[18px] bg-surface-muted px-4 py-2.5"
                    >
                      {treasure && (
                        <PixelSticker sticker={treasure} className="size-9" />
                      )}
                      <span className="flex-1">
                        <span className="block font-display text-lg font-bold text-ink">
                          {lesson?.topic ?? "Завдання"}
                        </span>
                        <span className="block text-sm text-ink-muted">
                          {dayMonthFormatter.format(
                            new Date(completion.finishedAt),
                          )}
                          {total > 0 && ` · з першого разу ${right} з ${total}`}
                        </span>
                      </span>
                      {lesson && (
                        <Link
                          href={`/play/${group.id}/lesson/${lesson.id}`}
                          className={cn(
                            GAME_BUTTON_WHITE,
                            "px-4 py-1.5 text-base",
                          )}
                        >
                          Ще раз
                          <span className="sr-only">: {lesson.topic}</span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <HeroDialog dialogRef={heroDialogRef} student={student} />
    </Screen>
  );
};

const Screen = ({
  groupId,
  children,
}: {
  groupId: string;
  children: ReactNode;
}) => (
  <main className="min-h-screen p-6">
    <WorldBackdrop />
    <Link
      href={`/play/${groupId}`}
      className={cn(GAME_BUTTON_WHITE, "mb-6 w-max px-5 py-2.5 text-lg")}
    >
      <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />У мій
      світ
    </Link>
    {children}
  </main>
);

const Stat = ({ value, label }: { value: number; label: string }) => (
  <li className={cn(GAME_PANEL, "flex flex-col items-center p-3 text-center")}>
    <span className="font-display text-3xl font-bold text-ink tabular-nums">
      {value}
    </span>
    <span className="text-sm font-bold text-ink-muted">{label}</span>
  </li>
);

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="mt-4 rounded-[18px] bg-surface-muted p-5 text-lg text-ink-muted">
    {children}
  </p>
);

type NextHomeworkProps = { groupId: string; lesson?: Lesson; tried: boolean };

const NextHomework = ({ groupId, lesson, tried }: NextHomeworkProps) => {
  if (!lesson) {
    return (
      <section
        aria-labelledby="next-heading"
        className={cn(GAME_PANEL, "p-5 text-center")}
      >
        <h2
          id="next-heading"
          className="font-display text-xl font-bold text-ink"
        >
          Усе домашнє зроблено! 🎉
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Нове завдання з’явиться у твоєму світі.
        </p>
      </section>
    );
  }
  const days = lesson.dueDate ? daysUntil(lesson.dueDate) : null;
  return (
    <section
      aria-labelledby="next-heading"
      className={cn(GAME_PANEL, "flex flex-col gap-3 p-5")}
    >
      <h2
        id="next-heading"
        className="text-sm font-bold tracking-wide text-brand-700 uppercase"
      >
        Наступне домашнє
      </h2>
      <p className="font-display text-2xl leading-tight font-bold text-ink">
        {lesson.topic}
      </p>
      {days !== null && (
        <p
          className={cn(
            "text-sm font-bold",
            days <= 1 ? "text-peach-700" : "text-ink-muted",
          )}
        >
          ⏰ Здати {relativeDue(days)}
        </p>
      )}
      {canStillEarnLegendary(lesson.createdAt, lesson.dueDate) && (
        <p className="rounded-[14px] bg-gold-100 px-3 py-2 text-sm font-bold text-gold-800">
          ⚡ Зроби швидко — і отримаєш легендарку!
        </p>
      )}
      <Link
        href={`/play/${groupId}/lesson/${lesson.id}`}
        className={cn(GAME_BUTTON_PRIMARY, "px-5 py-3 text-lg")}
      >
        <Play aria-hidden="true" className="size-5 fill-current" />
        {tried ? "Ще одна спроба" : "Грати"}
        <span className="sr-only">: {lesson.topic}</span>
      </Link>
    </section>
  );
};

type MyDictionaryProps = { groupId: string; folders: KidFolder[] };

const FOLDER_TONES = [
  "border-brand-700/30 bg-brand-50",
  "border-sky-700/30 bg-sky-100",
  "border-mint-700/30 bg-mint-100",
  "border-peach-700/30 bg-peach-100",
  "border-pink-700/30 bg-pink-100",
  "border-gold-700/30 bg-gold-100",
];

/** «Мій словник»: how many words the child knows, and the folders to open and learn. */
const MyDictionary = ({ groupId, folders }: MyDictionaryProps) => {
  const all = folders.flatMap((folder) => folder.words);
  const known = all.filter(
    (word) => word.level === "know" || word.level === "master",
  ).length;
  return (
    <section
      aria-labelledby="dictionary-heading"
      className={cn(GAME_PANEL, "flex flex-col gap-4 p-6")}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="dictionary-heading"
          className="font-display text-3xl font-bold text-ink"
        >
          📖 Мій словник
        </h2>
        {all.length > 0 && (
          <p className="font-display text-lg font-bold text-ink-muted tabular-nums">
            Знаю {known} з {all.length}
          </p>
        )}
      </div>
      {all.length === 0 ? (
        <Empty>Пройди перший острівець — і тут з’являться твої слова.</Empty>
      ) : (
        <>
          <KidProgressBar words={all} className="h-5" />
          <KidLevelCounts words={all} />
          <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3">
            {folders.map((folder, index) => (
              <li key={folder.id}>
                <Link
                  href={`/play/${groupId}/topic/${encodeURIComponent(folder.id)}`}
                  className={cn(
                    "flex h-full flex-col gap-3 rounded-[22px] border-[3px] border-b-[6px] p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 motion-reduce:transition-none",
                    FOLDER_TONES[index % FOLDER_TONES.length],
                  )}
                >
                  <span className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-2xl">
                      📁
                    </span>
                    <span
                      lang={folder.id === OTHER_FOLDER_ID ? undefined : "en"}
                      className="font-display text-xl leading-tight font-bold text-ink text-balance"
                    >
                      {folder.title}
                    </span>
                  </span>
                  <KidProgressBar words={folder.words} className="mt-auto" />
                  <span className="text-sm font-bold text-ink-muted tabular-nums">
                    {folder.words.length}{" "}
                    {plural(folder.words.length, "слово", "слова", "слів")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};

type HeroDialogProps = {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  student: Student;
};

const HeroDialog = ({ dialogRef, student }: HeroDialogProps) => {
  const current =
    student.avatar?.kind === "preset"
      ? student.avatar.id
      : STUDENT_AVATAR_PRESETS[0]?.id;
  const [avatarId, setAvatarId] = useState(current);
  const close = () => dialogRef.current?.close();

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (avatarId)
      updateStudent(student.id, { avatar: { kind: "preset", id: avatarId } });
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="hero-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className={cn(
        GAME_PANEL,
        "m-auto w-full max-w-2xl p-0 text-ink backdrop:bg-ink/50",
      )}
    >
      <form onSubmit={save} className="relative flex flex-col gap-6 p-8">
        <button
          type="button"
          onClick={close}
          aria-label="Закрити"
          className={cn(GAME_BUTTON_WHITE, "absolute top-6 right-6 size-12")}
        >
          <X aria-hidden="true" className="size-6" strokeWidth={2.5} />
        </button>
        <fieldset>
          <legend
            id="hero-dialog-title"
            className="mb-4 font-display text-3xl font-bold"
          >
            Обери свого героя
          </legend>
          <div className="grid grid-cols-7 gap-3">
            {STUDENT_AVATAR_PRESETS.map((preset) => (
              <label
                key={preset.id}
                title={preset.label}
                className={cn(
                  "flex cursor-pointer flex-col items-center rounded-[22px] border-4 p-1 transition-transform hover:scale-105 has-focus-visible:shadow-focus",
                  avatarId === preset.id
                    ? "border-brand-600 bg-brand-50"
                    : "border-transparent",
                )}
              >
                <input
                  type="radio"
                  name="hero-avatar"
                  checked={avatarId === preset.id}
                  onChange={() => setAvatarId(preset.id)}
                  className="sr-only"
                />
                <span className="sr-only">{preset.label}</span>
                <GroupAvatar
                  avatar={{ kind: "preset", id: preset.id }}
                  size="md"
                />
              </label>
            ))}
          </div>
        </fieldset>
        <Link
          href={`/play/${student.groupId}/wardrobe`}
          className="flex items-center gap-4 rounded-[22px] border-[3px] border-b-8 border-lime-700/40 bg-lime-100 p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <KubikPixel mood="happy" className="size-14 shrink-0" />
          <span className="flex-1">
            <span className="block font-display text-xl font-bold text-ink">
              Персонаж ⚔️
            </span>
            <span className="block text-ink-muted">
              Вдягай обладунки з сундука: що кращі речі, то більші атака й броня для бою з босом.
            </span>
          </span>
          <ChevronRight aria-hidden="true" className="size-6 text-ink" strokeWidth={2.5} />
        </Link>
        <button
          type="submit"
          className={cn(GAME_BUTTON_PRIMARY, "self-center px-10 py-4 text-xl")}
        >
          Готово
        </button>
      </form>
    </dialog>
  );
};

type TeacherNote = ReturnType<typeof teacherNotesFor>[number];

/** The teacher's personal words after the last lessons: shown only to this child. */
const TeacherNotes = ({ notes }: { notes: TeacherNote[] }) => {
  if (notes.length === 0) return null;
  return (
    <section
      aria-labelledby="teacher-notes-heading"
      className={cn(GAME_PANEL, "flex flex-col gap-3 p-5")}
    >
      <h2
        id="teacher-notes-heading"
        className="font-display text-xl font-bold text-ink"
      >
        💬 Вчителька пише тобі
      </h2>
      <ul className="flex flex-col gap-2">
        {notes.map((note) => (
          <li
            key={note.lessonId}
            className="rounded-[16px] bg-brand-50 px-4 py-3"
          >
            <p className="text-xs font-bold text-ink-muted">
              {dayMonthFormatter.format(new Date(note.createdAt))} ·{" "}
              {note.topic}
            </p>
            <p className="text-ink">{note.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
};

type WeakSpotsProps = {
  grammar: { topic: string; count: number }[];
  words: WordProgress[];
  practiceHref: string;
};

/** What to work on: grammar topics with mistakes and the trickiest words. */
const WeakSpots = ({ grammar, words, practiceHref }: WeakSpotsProps) => {
  if (grammar.length === 0 && words.length === 0) return null;
  return (
    <section
      aria-labelledby="weak-spots-heading"
      className={cn(GAME_PANEL, "flex flex-col gap-3 p-5")}
    >
      <h2
        id="weak-spots-heading"
        className="font-display text-xl font-bold text-ink"
      >
        🎯 Над чим попрацювати
      </h2>
      {grammar.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-bold text-ink-muted uppercase">
            Граматика
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {grammar.map((item) => (
              <li
                key={item.topic}
                className="rounded-full bg-peach-100 px-3 py-1 text-sm font-bold text-ink"
              >
                {item.topic}{" "}
                <span className="text-peach-700">· {item.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {words.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-bold text-ink-muted uppercase">
            Слова
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {words.map((word) => (
              <li
                key={word.term}
                lang="en"
                className="rounded-full bg-peach-100 px-3 py-1 text-sm font-bold text-ink"
              >
                {word.term}
              </li>
            ))}
          </ul>
        </div>
      )}
      {words.length > 0 && (
        <Link
          href={practiceHref}
          className={cn(GAME_BUTTON_PRIMARY, "px-4 py-2.5 text-base")}
        >
          Потренувати слова
        </Link>
      )}
    </section>
  );
};
