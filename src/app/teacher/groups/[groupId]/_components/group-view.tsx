"use client";

import {
  Backpack,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDot,
  Circle,
  Copy,
  ImagePlus,
  X,
  MessageSquareText,
  MonitorPlay,
  Pencil,
  Plus,
  Presentation,
  Settings,
  Share2,
  UserPlus,
  UserRound,
  Video,
} from "lucide-react";
import { BookA } from "lucide-react";
import { plural } from "@/lib/plural";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/page-header";
import { GroupAvatar } from "@/components/group-avatar";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { LessonOriginBadge } from "@/components/lesson-origin-badge";
import { gameWordGroup, groupLessonWords, playsWords } from "@/lib/word-groups";
import { dictionaryWordCount, groupDictionary } from "@/lib/group-dictionary";
import { Toast } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";
import { bookTitle, findBook } from "@/lib/catalog/books";
import { findGame, type GameCategory } from "@/lib/catalog/games";
import { MaterialLink } from "@/components/material-link";
import { cn } from "@/lib/cn";
import { daysUntil, formatDueDate, relativeDue } from "@/lib/due-date";
import { describeSchedule, formatSchedule, formatShortDay, meetingLabel, nextLessonDates } from "@/lib/schedule";
import {
  finishedCount,
  setTopicCover,
  syncGroupTopics,
  updateLesson,
  topicCoverKey,
  useIsClient,
  useTeacherState,
  type Group,
  type Lesson,
  type LessonKind,
  type GrammarBlock,
  type UnitContent,
  unitGrammars,
} from "@/lib/teacher-store";
import { deletePhoto, savePhoto, shrinkPhoto } from "@/lib/photo-store";
import { coverEmojiFor } from "@/lib/topic-cover";
import { HomeworkPhoto } from "@/components/homework-photo";
import { AvatarDialog } from "./avatar-dialog";
import { courseStatus, type UnitStatus } from "./course-status";
import { DeleteLessonButton } from "./delete-lesson-button";
import { DeleteStudentButton } from "./delete-student-button";
import { GroupOverview } from "./group-overview";
import { GroupRail } from "./group-rail";
import { Asterisk, BubbleWord, HeroDoodles, MarkerLoop, Snowflake, Sparkles } from "@/components/hero-doodles";
import { InviteDialog } from "./invite-dialog";
import { LessonFeedbackBlock } from "./lesson-feedback";
import { FolderTile, folderTone } from "../dictionary/_components/dictionary-view";

const CATEGORY_TONES: Record<GameCategory, BadgeTone> = {
  words: "brand",
  sentences: "lime",
  reading: "pink",
  listening: "sky",
  video: "peach",
  movement: "mint",
};

const MAX_WORD_CUBES = 6;

const dateFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

const TABS = [
  { id: "overview", label: "Огляд" },
  { id: "lessons", label: "Уроки" },
  { id: "homework", label: "Домашні" },
  { id: "book", label: "Книга" },
  { id: "dictionary", label: "Словник" },
  { id: "students", label: "Учні" },
  { id: "parents", label: "Батьки" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const isTab = (value: string | null): value is TabId => TABS.some((tab) => tab.id === value);

export const GroupView = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const state = useTeacherState();
  const { groups, lessons, units: unitContents, books, feedback } = state;
  const isClient = useIsClient();
  const inviteDialogRef = useRef<HTMLDialogElement>(null);
  const avatarDialogRef = useRef<HTMLDialogElement>(null);
  const [toastKey, setToastKey] = useState(0);
  const group = groups.find((item) => item.id === groupId);
  const tabParam = searchParams.get("tab");
  const tab: TabId = isTab(tabParam) ? tabParam : "overview";

  // Children see the dictionary's folders in «Мій словник», so keep their copy in step whenever the group is open.
  const foldersJson = group
    ? JSON.stringify(groupDictionary(state, group).dictionary.folders)
    : "[]";
  const activeGroupId = group?.id;
  useEffect(() => {
    if (activeGroupId) syncGroupTopics(activeGroupId, JSON.parse(foldersJson));
  }, [activeGroupId, foldersJson]);

  if (!isClient) return null;
  if (!group) return <GroupNotFound />;

  const groupLessons = lessons
    .filter((lesson) => lesson.groupId === group.id)
    .toReversed();
  const inviteUrl = `${window.location.origin}/join/${group.inviteCode}`;
  const openInvite = () => inviteDialogRef.current?.showModal();
  const openTab = (next: TabId) =>
    router.replace(next === "overview" ? `/teacher/groups/${group.id}` : `/teacher/groups/${group.id}?tab=${next}`, {
      scroll: false,
    });

  const book = findBook(group.bookId, books);
  const course = book ? courseStatus({ book, lessons: groupLessons, unitContents, feedback }) : null;
  // Before the first lesson of a unit nothing is "current" yet; the unit up next is where the class is now.
  const unitStatuses: UnitStatus[] =
    book && course
      ? book.units.map((unit) =>
          course.currentUnit?.id === unit.id && course.statusOf(unit.id) === "next" ? "current" : course.statusOf(unit.id),
        )
      : [];
  const bookProgress =
    book && course
      ? {
          title: book.title,
          done: course.doneCount,
          total: book.units.length,
          units: book.units.map((unit, index) => ({ title: unit.title, status: unitStatuses[index] })),
          currentUnit: course.currentUnit
            ? [...new Set([course.currentUnit.title, unitContents[course.currentUnit.id]?.topic])].filter(Boolean).join(" · ")
            : undefined,
        }
      : null;
  const counts: Partial<Record<TabId, number>> = {
    lessons: groupLessons.filter((lesson) => lesson.kind === "lesson").length,
    homework: groupLessons.filter((lesson) => lesson.kind === "homework").length,
  };

  return (
    <div className="flex items-start gap-4 md:gap-6">
      <GroupRail groups={groups} activeId={group.id} />
      <div className="min-w-0 flex-1">
        <GroupHero
          group={group}
          book={bookProgress}
          onInvite={openInvite}
          onChangeAvatar={() => avatarDialogRef.current?.showModal()}
        />

        <nav aria-label="Розділи групи" className="relative z-10 mb-6 flex gap-1 overflow-x-auto rounded-full border-2 border-white bg-white p-1.5 shadow-[0_10px_30px_-20px_rgb(91_33_182/0.45)]">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => openTab(item.id)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 font-bold whitespace-nowrap transition-colors focus-visible:outline-none",
                tab === item.id
                  ? "bg-brand-600 text-white shadow-[0_3px_0_var(--color-brand-800)]"
                  : "text-ink-muted hover:bg-brand-50 hover:text-brand-700 focus-visible:shadow-focus",
              )}
            >
              {item.label}
              {counts[item.id] !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-2 text-xs tabular-nums",
                    tab === item.id ? "bg-white/25" : "bg-brand-100 text-brand-700",
                  )}
                >
                  {counts[item.id]}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute -inset-x-6 top-16 -bottom-6">
          <span className="absolute top-0 -left-4 size-72 rounded-full bg-brand-300/45 blur-3xl" />
          <span className="absolute top-1/3 -right-4 size-72 rounded-full bg-lime-300/45 blur-3xl" />
          <span className="absolute bottom-0 left-1/3 size-64 rounded-full bg-pink-100 blur-3xl" />
        </span>
        <div className="relative rounded-card border-2 border-white bg-white/80 p-6 shadow-[0_10px_30px_-20px_rgb(91_33_182/0.45)] backdrop-blur-xl">
        {tab === "overview" && (
          <GroupOverview
            group={group}
            lessons={groupLessons}
            book={bookProgress}
            onOpenTab={openTab}
          />
        )}
        {tab === "lessons" && <LessonsSection group={group} lessons={groupLessons} kind="lesson" />}
        {tab === "homework" && <LessonsSection group={group} lessons={groupLessons} kind="homework" />}
        {tab === "book" && (
          <CourseProgress group={group} lessons={groupLessons} unitContents={unitContents} />
        )}
        {tab === "dictionary" && <DictionaryCard group={group} />}
        {tab === "students" && <StudentsCard group={group} onInvite={openInvite} />}
        {tab === "parents" && <ParentsCard studentCount={group.studentCount} />}
        </div>
        </div>
      </div>

      <InviteDialog
        dialogRef={inviteDialogRef}
        group={group}
        inviteUrl={inviteUrl}
      />
      <AvatarDialog
        key={JSON.stringify(group.avatar ?? null)}
        dialogRef={avatarDialogRef}
        group={group}
        onSaved={() => setToastKey((key) => key + 1)}
      />
      {toastKey > 0 && <Toast key={toastKey} message="Фото групи збережено" />}
    </div>
  );
};

type GroupHeroProps = {
  group: Group;
  book: { title: string; done: number; total: number; currentUnit?: string } | null;
  onInvite: () => void;
  onChangeAvatar: () => void;
};

/** The group's card: who they are, where they are in the book, and the two main actions. */
const GroupHero = ({ group, book, onInvite, onChangeAvatar }: GroupHeroProps) => {
  const { books } = useTeacherState();
  const schedule = formatSchedule(group);
  const scheduleForReaders = describeSchedule(group);

  return (
    <section className="relative mb-5 overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 p-5 text-white sm:p-7">
      <span aria-hidden="true" className="absolute -top-24 -left-16 size-72 rounded-full bg-brand-400/40 blur-3xl" />
      <span aria-hidden="true" className="absolute -right-10 -bottom-24 size-72 rounded-full bg-pink-100/20 blur-3xl" />
      <HeroDoodles />

      <div className="relative grid items-stretch gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:gap-8">
        <div className="flex min-w-0 flex-col justify-between gap-6">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
            <button
              type="button"
              onClick={onChangeAvatar}
              aria-label="Змінити фото групи"
              className="group/avatar relative shrink-0 cursor-pointer rounded-[28px] ring-4 ring-white/25 focus-visible:outline-none focus-visible:shadow-focus"
            >
              <GroupAvatar avatar={group.avatar} size="xl" />
              <span
                aria-hidden="true"
                className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-white text-ink transition-transform group-hover/avatar:scale-110"
              >
                <Pencil className="size-3.5" strokeWidth={2.5} />
              </span>
            </button>
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                  {group.currentLevel} → {group.targetLevel}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                  {bookTitle(group.bookId, group.customBookTitle, books)}
                </span>
              </div>
              <h1 className="font-display text-3xl leading-tight font-bold text-balance sm:text-4xl">{group.name}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-brand-100">
                <CalendarDays aria-hidden="true" className="size-5" strokeWidth={2.25} />
                {schedule ? (
                  <>
                    <span aria-hidden="true">{schedule}</span>
                    <span className="sr-only">Заняття: {scheduleForReaders}</span>
                  </>
                ) : (
                  <Link
                    href={`/teacher/groups/${group.id}/edit`}
                    className="rounded-full border-2 border-dashed border-white/45 px-3 py-0.5 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    + Додати розклад
                  </Link>
                )}
                <span aria-hidden="true">·</span>
                {group.studentCount} {plural(group.studentCount, "учень", "учні", "учнів")}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/teacher/groups/${group.id}/lessons/new?kind=lesson`}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 font-bold text-ink shadow-[0_5px_0_rgb(0_0_0/0.16)] transition-transform hover:-translate-y-0.5 hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
            >
              <Presentation aria-hidden="true" className="size-5 text-brand-600" strokeWidth={2.25} />
              Підготувати урок
            </Link>
            <Link
              href={`/teacher/groups/${group.id}/lessons/new?kind=homework`}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-lime-500 px-5 font-bold text-ink shadow-[0_5px_0_rgb(0_0_0/0.16)] transition-transform hover:-translate-y-0.5 hover:bg-lime-400 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
            >
              <Backpack aria-hidden="true" className="size-5" strokeWidth={2.25} />
              Задати домашнє
            </Link>
            {group.meetingUrl ? (
              <a
                href={group.meetingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white/15 px-5 font-bold transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <Video aria-hidden="true" className="size-5" strokeWidth={2.25} />
                {meetingLabel(group.meetingUrl)}
                <span className="sr-only"> (відкриється в новій вкладці)</span>
              </a>
            ) : (
              <Link
                href={`/teacher/groups/${group.id}/edit`}
                className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-dashed border-white/40 px-4 font-bold text-white/85 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <Video aria-hidden="true" className="size-5" strokeWidth={2.25} />
                Посилання на заняття
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3">
        <div className="flex justify-end gap-1 self-end rounded-full bg-white/12 p-1 ring-1 ring-white/20 backdrop-blur-sm">
          <button
            type="button"
            onClick={onInvite}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-brand-700 transition-[transform,background-color] hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96]"
          >
            <Share2 aria-hidden="true" className="size-4" strokeWidth={2.5} />
            Запросити
          </button>
          <Link
            href={`/teacher/groups/${group.id}/edit`}
            aria-label="Налаштування групи"
            title="Налаштування групи"
            className="group/gear flex size-9 items-center justify-center rounded-full text-white transition-[transform,background-color] hover:bg-white/20 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.94]"
          >
            <Settings
              aria-hidden="true"
              className="size-5 transition-transform duration-500 group-hover/gear:rotate-90 motion-reduce:transition-none"
              strokeWidth={2.25}
            />
          </Link>
        </div>
        <div className="relative rounded-[1.5rem] bg-white/12 px-4 py-3.5 ring-1 ring-white/20 backdrop-blur-md">
          {book ? (
            <>
              <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-brand-100 uppercase">
                <BookOpen aria-hidden="true" className="size-4" strokeWidth={2} />
                Прогрес по книзі
              </p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold tabular-nums">
                  {book.done} з {book.total}
                </span>
                <span className="text-sm font-semibold text-brand-100">
                  {plural(book.total, "юніта", "юнітів", "юнітів")} пройдено
                </span>
              </p>
              <ol aria-hidden="true" className="mt-3 flex gap-1">
                {Array.from({ length: book.total }, (_, index) => (
                  <li
                    key={index}
                    className={cn("h-1.5 flex-1 rounded-full", index < book.done ? "bg-lime-300" : "bg-white/20")}
                  />
                ))}
              </ol>
            </>
          ) : (
            <p className="font-semibold text-brand-100">
              Книгу не вибрано.{" "}
              <Link href={`/teacher/groups/${group.id}/edit`} className="text-white underline underline-offset-4">
                Обрати книгу
              </Link>
            </p>
          )}
        </div>
        </div>
      </div>
    </section>
  );
};

const GroupNotFound = () => (
  <>
    <PageHeader
      title="Групу не знайдено"
      back={{ href: "/teacher", label: "Головна" }}
    />
    <p className="text-ink-muted">
      Можливо, її створили в іншому браузері: поки що групи зберігаються лише
      локально.
    </p>
  </>
);

type LessonsSectionProps = { group: Group; lessons: Lesson[]; kind: LessonKind };

/** Sunday of this week, as "YYYY-MM-DD": the line between «Цей тиждень» and «Далі». */
const endOfWeek = () => {
  const day = new Date();
  day.setDate(day.getDate() + ((7 - day.getDay()) % 7));
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
};

/**
 * Lessons (or homework) by time: this week, later, without a date; past ones folded away below.
 * A row opens into the details.
 */
const LessonsSection = ({ group, lessons, kind }: LessonsSectionProps) => {
  const items = lessons.filter((lesson) => lesson.kind === kind);
  const upcoming = items
    .filter((lesson) => !isPast(lesson))
    .toSorted((a, b) => (lessonDay(a) ?? "9999").localeCompare(lessonDay(b) ?? "9999"));
  const past = items
    .filter(isPast)
    .toSorted((a, b) => (lessonDay(b) ?? "").localeCompare(lessonDay(a) ?? ""));
  const weekEnd = endOfWeek();
  const thisWeek = upcoming.filter((lesson) => {
    const day = lessonDay(lesson);
    return day !== null && day <= weekEnd;
  });
  const later = upcoming.filter((lesson) => {
    const day = lessonDay(lesson);
    return day !== null && day > weekEnd;
  });
  const undated = upcoming.filter((lesson) => lessonDay(lesson) === null);
  const isLesson = kind === "lesson";

  return (
    <section aria-labelledby="lessons-heading" className="flex min-w-0 flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2
          id="lessons-heading"
          tabIndex={-1}
          className="font-display text-2xl font-bold text-ink focus:outline-none"
        >
          {isLesson ? "Уроки" : "Домашні"}
        </h2>
        {upcoming.length > 0 && (
          <Link
            href={`/teacher/groups/${group.id}/lessons/new?kind=${kind}`}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-full px-5 font-bold transition-transform focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
              isLesson ? "bg-brand-600 text-white hover:bg-brand-700" : "bg-lime-500 text-ink hover:bg-lime-400",
            )}
          >
            <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
            {isLesson ? "Підготувати урок" : "Задати домашнє"}
          </Link>
        )}
      </div>

      {upcoming.length === 0 && <NothingAhead group={group} kind={kind} hasPast={past.length > 0} />}
      <LessonGroup title="Цей тиждень" lessons={thisWeek} group={group} />
      <LessonGroup title="Далі" lessons={later} group={group} />
      <LessonGroup title="Без дати" lessons={undated} group={group} />

      {past.length > 0 && (
        <details className="group/past" open={upcoming.length === 0}>
          <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-full px-2 py-1 text-sm font-bold tracking-wide text-ink-muted uppercase hover:text-ink focus-visible:outline-none focus-visible:shadow-focus [&::-webkit-details-marker]:hidden">
            <ChevronRight aria-hidden="true" className="size-4 transition-transform group-open/past:rotate-90" strokeWidth={2.5} />
            Минулі
            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-700 tabular-nums">{past.length}</span>
          </summary>
          <ul className="mt-3 flex flex-col gap-2">
            {past.map((lesson) => (
              <li key={lesson.id}>
                <LessonRow lesson={lesson} group={group} past />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
};

type LessonGroupProps = { title: string; lessons: Lesson[]; group: Group };

const LessonGroup = ({ title, lessons, group }: LessonGroupProps) =>
  lessons.length === 0 ? null : (
    <div>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
        {title}
        <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-700 tabular-nums">{lessons.length}</span>
      </h3>
      <ul className="flex flex-col gap-2">
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <LessonRow lesson={lesson} group={group} />
          </li>
        ))}
      </ul>
    </div>
  );

type NothingAheadProps = { group: Group; kind: LessonKind; hasPast: boolean };

/** Nothing planned yet: a bright invitation with the next lesson's date when the schedule knows it. */
const NothingAhead = ({ group, kind, hasPast }: NothingAheadProps) => {
  const isLesson = kind === "lesson";
  const [nextDate] = nextLessonDates(group.scheduleDays ?? [], 1);
  return (
    <div
      className={cn(
        "relative min-h-48 overflow-hidden rounded-card p-7",
        isLesson ? "bg-gradient-to-br from-brand-500 to-brand-700 text-white" : "bg-lime-300 text-ink",
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
        <MarkerLoop
          className={cn("right-[3rem] -bottom-8 w-80 rotate-[4deg]", isLesson ? "text-brand-400" : "text-lime-200")}
        />
        <BubbleWord
          className={cn(
            "top-1/2 right-10 hidden -translate-y-1/2 -rotate-6 text-[4.5rem] xl:block",
            isLesson ? "text-lime-300" : "text-brand-600",
          )}
        >
          {isLesson ? "let’s go!" : "play time!"}
        </BubbleWord>
        <Asterisk className={cn("top-5 right-[24rem] size-14 -rotate-12", isLesson ? "text-pink-100" : "text-brand-600")} />
        <Sparkles className={cn("right-8 bottom-6 size-9", isLesson ? "text-white" : "text-pink-700")} />
        <Snowflake className={cn("top-5 right-10 size-7 rotate-12", isLesson ? "text-lime-300" : "text-white")} />
        <span
          lang="en"
          className={cn(
            "absolute right-[21rem] bottom-6 rotate-[6deg] rounded-[18px] rounded-br-[4px] px-3 py-1 font-display text-sm font-bold shadow-[0_5px_0_rgb(0_0_0/0.14)]",
            isLesson ? "bg-pink-100 text-brand-700" : "bg-white text-brand-700",
          )}
        >
          {isLesson ? "new lesson" : "homework"}
        </span>
      </span>
      <div className="relative flex max-w-md flex-col items-start gap-4">
        <div>
          <p
            className={cn(
              "flex items-center gap-2 text-sm font-bold tracking-wide uppercase",
              isLesson ? "text-brand-100" : "text-ink/70",
            )}
          >
            {isLesson ? (
              <Presentation aria-hidden="true" className="size-5" strokeWidth={2} />
            ) : (
              <Backpack aria-hidden="true" className="size-5" strokeWidth={2} />
            )}
            {isLesson ? "Урок" : "Домашнє"}
          </p>
          <p className="mt-3 font-display text-2xl leading-snug font-bold text-balance">
            {isLesson
              ? nextDate
                ? `Наступне заняття: ${formatShortDay(nextDate)}${group.scheduleTime ? ` о ${group.scheduleTime}` : ""}`
                : "Наступний урок ще не створено"
              : "Відкритих домашніх немає"}
          </p>
          <p className={cn("mt-2", isLesson ? "text-brand-100" : "text-ink/75")}>
            {isLesson
              ? "Зберіть урок з юніту книги або з власної теми: ігри й слова підтягнуться самі."
              : hasPast
                ? "Задайте нове до наступного уроку, щоб діти не випадали з ритму."
                : "Задайте перше домашнє: діти пограють удома й ви побачите, хто здав."}
          </p>
        </div>
        <Link
          href={`/teacher/groups/${group.id}/lessons/new?kind=${kind}`}
          className={cn(
            "inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-bold shadow-[0_5px_0_rgb(0_0_0/0.14)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
            isLesson ? "text-brand-700" : "text-ink",
          )}
        >
          <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
          {isLesson ? "Підготувати урок" : "Задати домашнє"}
        </Link>
      </div>
    </div>
  );
};

/** Lessons sort by their day, homework by its deadline. */
const lessonDay = (lesson: Lesson) =>
  (lesson.kind === "homework" ? lesson.dueDate : lesson.date) ?? null;

const isPast = (lesson: Lesson) => {
  const day = lessonDay(lesson);
  return day ? daysUntil(day) < 0 : false;
};

const shortDate = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "short" });

type LessonRowProps = { lesson: Lesson; group: Group; past?: boolean };

/** One line per lesson: day, title, what's inside, the main action and quick ones. Opens into the details. */
const LessonRow = ({ lesson, group, past = false }: LessonRowProps) => {
  const [open, setOpen] = useState(false);
  const { completions, students } = useTeacherState();
  const style = KIND_STYLES[lesson.kind];
  const Icon = style.icon;
  const day = lessonDay(lesson);
  const submitted = finishedCount(completions, lesson.id);
  const submitters = students.filter((student) =>
    completions.some((completion) => completion.lessonId === lesson.id && completion.studentId === student.id),
  );
  const panelId = `lesson-panel-${lesson.id}`;
  const otherKind: LessonKind = lesson.kind === "lesson" ? "homework" : "lesson";
  const isToday = day !== null && daysUntil(day) === 0;

  return (
    <div
      className={cn(
        "rounded-card border-2 bg-surface-card transition-[border-color,box-shadow]",
        open ? "border-brand-300 shadow-[0_8px_24px_-16px_rgb(91_33_182/0.45)]" : "border-line hover:border-brand-200",
      )}
    >
      <div className="flex items-center gap-4 p-3 pr-4">
        <span
          className={cn(
            "flex w-16 shrink-0 flex-col items-center rounded-2xl py-1.5 text-center",
            past ? "bg-surface-muted text-ink-subtle" : isToday ? "bg-brand-600 text-white" : style.tile,
          )}
        >
          {day ? (
            <>
              <span className="font-display text-xl leading-none font-bold">{new Date(`${day}T00:00:00`).getDate()}</span>
              <span className="text-xs font-bold">{shortDate.format(new Date(`${day}T00:00:00`)).split(" ")[1]}</span>
            </>
          ) : (
            <Icon aria-hidden="true" className="my-1 size-6" strokeWidth={2.25} />
          )}
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="min-w-0 flex-1 rounded-xl text-left focus-visible:outline-none focus-visible:shadow-focus"
        >
          <span className="flex flex-wrap items-center gap-2">
            {past && <CircleCheck aria-hidden="true" className="size-4 text-lime-700" strokeWidth={2.5} />}
            <span className={cn("truncate font-display text-lg font-bold", past ? "text-ink-muted" : "text-ink")}>
              {lesson.topic}
            </span>
            <LessonOriginBadge lesson={lesson} />
          </span>
          {/* Homework keeps the row short: the date is in the tile, the games and words are in the details. */}
          {lesson.kind === "homework" ? (
            <span className="block truncate text-sm text-ink-muted">
              {day ? (daysUntil(day) < 0 ? "термін минув" : `здати ${relativeDue(daysUntil(day))}`) : "без терміну"}
            </span>
          ) : (
          <span className="block truncate text-sm text-ink-muted">
            {day &&
              `${formatDueDate(day)} (${relativeLessonDay(daysUntil(day))}) · `}
            {`${lesson.gameIds.length} ${plural(lesson.gameIds.length, "гра", "гри", "ігор")}`}
            {` · ${lesson.words.length} ${plural(lesson.words.length, "слово", "слова", "слів")}`}
            {lesson.grammarTopic && ` · ${lesson.grammarTopic}`}
          </span>
          )}
        </button>
        {lesson.kind === "homework" && (
          <span
            title={submitters.map((student) => student.name).join(", ") || undefined}
            className="flex shrink-0 items-center gap-2 rounded-full bg-lime-100 py-1 pr-3 pl-1 text-sm font-bold text-lime-700 tabular-nums"
          >
            {submitters.length > 0 && (
              <span className="flex -space-x-2">
                {submitters.slice(0, 4).map((student) => (
                  <GroupAvatar
                    key={student.id}
                    avatar={student.avatar}
                    size="sm"
                    className="size-7 overflow-hidden rounded-full text-base ring-2 ring-lime-100 [&>*]:size-5"
                  />
                ))}
              </span>
            )}
            <span className={cn(submitters.length === 0 && "pl-2")}>
              здали {submitted} з {group.studentCount}
            </span>
          </span>
        )}
        {lesson.kind === "lesson" && !past && (
          <Link
            href={`/present/${group.id}/${lesson.id}`}
            target="_blank"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-brand-600 px-4 text-sm font-bold text-white transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
          >
            <MonitorPlay aria-hidden="true" className="size-4" strokeWidth={2.5} />
            Показати
            <span className="sr-only"> (відкриється в новій вкладці)</span>
          </Link>
        )}
        <span className="flex shrink-0 items-center gap-0.5">
          <RowAction href={`/teacher/groups/${group.id}/lessons/new?from=${lesson.id}&kind=${lesson.kind}`} label="Дублювати">
            <Copy className="size-5" strokeWidth={2.25} />
          </RowAction>
          <RowAction
            href={`/teacher/groups/${group.id}/lessons/new?from=${lesson.id}&kind=${otherKind}`}
            label={otherKind === "homework" ? "Задати додому" : "Зробити уроком"}
          >
            {otherKind === "homework" ? (
              <Backpack className="size-5" strokeWidth={2.25} />
            ) : (
              <Presentation className="size-5" strokeWidth={2.25} />
            )}
          </RowAction>
          <RowAction href={`/teacher/groups/${group.id}/lessons/new?edit=${lesson.id}`} label="Редагувати">
            <Pencil className="size-5" strokeWidth={2.25} />
          </RowAction>
          <span className="group/act relative">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              aria-label={open ? "Згорнути" : "Деталі"}
              onClick={() => setOpen((value) => !value)}
              className={cn(
                "flex size-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                open ? "bg-brand-100 text-brand-700" : "text-ink-muted hover:bg-brand-50 hover:text-brand-700",
              )}
            >
              <ChevronDown aria-hidden="true" className={cn("size-5 transition-transform", open && "rotate-180")} strokeWidth={2.5} />
            </button>
            <ActionTip>{open ? "Згорнути" : "Деталі"}</ActionTip>
          </span>
        </span>
      </div>
      {open && (
        <div id={panelId} className="border-t-2 border-line">
          <LessonCard lesson={lesson} studentCount={group.studentCount} groupId={group.id} embedded />
        </div>
      )}
    </div>
  );
};

/** Dark label above an icon button, on hover and keyboard focus; the parent carries `group/act`. */
const ActionTip = ({ children }: { children: ReactNode }) => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-20 -translate-x-1/2 translate-y-1 rounded-lg bg-ink px-2.5 py-1 text-xs font-bold whitespace-nowrap text-white opacity-0 transition-[opacity,transform] group-hover/act:translate-y-0 group-hover/act:opacity-100 group-has-focus-visible/act:translate-y-0 group-has-focus-visible/act:opacity-100"
  >
    {children}
  </span>
);

type RowActionProps = {
  href: string;
  label: string;
  newTab?: boolean;
  children: ReactNode;
};

/** Round icon link; its name shows above it on hover and focus, and is read out by screen readers. */
const RowAction = ({ href, label, newTab = false, children }: RowActionProps) => (
  <span className="group/act relative">
    <Link
      href={href}
      target={newTab ? "_blank" : undefined}
      className="flex size-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <span aria-hidden="true">{children}</span>
      <span className="sr-only">
        {label}
        {newTab && " (відкриється в новій вкладці)"}
      </span>
    </Link>
    <ActionTip>{label}</ActionTip>
  </span>
);

const KIND_STYLES: Record<
  LessonKind,
  { label: string; icon: typeof Presentation; tile: string; badge: BadgeTone }
> = {
  lesson: {
    label: "Урок",
    icon: Presentation,
    tile: "bg-brand-100 text-brand-700",
    badge: "brand",
  },
  homework: {
    label: "Домашнє",
    icon: Backpack,
    tile: "bg-lime-200 text-lime-700",
    badge: "lime",
  },
};

type LessonCardProps = {
  lesson: Lesson;
  studentCount: number;
  groupId: string;
  /** Inside a lesson row: the row already shows the title and date, so the card drops its own header and frame. */
  embedded?: boolean;
};

const LessonCard = ({ lesson, studentCount, groupId, embedded = false }: LessonCardProps) => {
  const [showAllWords, setShowAllWords] = useState(false);
  const [openTopicId, setOpenTopicId] = useState<string | null>(null);
  const topics = groupLessonWords(lesson);
  const openTopic = topics.find((topic) => topic.id === openTopicId);
  const style = KIND_STYLES[lesson.kind];
  const Icon = style.icon;
  const words = lesson.words.map((word) => word.split("—")[0]?.trim() ?? word);
  const hiddenWordCount = Math.max(words.length - MAX_WORD_CUBES, 0);
  const shownWords = showAllWords ? words : words.slice(0, MAX_WORD_CUBES);
  const createdOn = dateFormatter.format(new Date(lesson.createdAt));
  const day = lesson.kind === "homework" ? lesson.dueDate : lesson.date;
  const wordListId = `words-${lesson.id}`;
  const { completions } = useTeacherState();
  const submitted = finishedCount(completions, lesson.id);

  return (
    <article
      className={cn(
        "flex flex-col gap-5",
        embedded ? "px-6 pt-5 pb-5" : "rounded-card border-2 border-line bg-surface-card p-6",
      )}
    >
      {/* In a row the header already says «здали 2 з 4», so the embedded card skips its own header. */}
      {embedded ? null : (
      <header className="flex items-start gap-4">
        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-2xl",
            style.tile,
          )}
        >
          <Icon aria-hidden="true" className="size-6" strokeWidth={2.25} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-display text-xl font-bold leading-tight text-ink">
              {lesson.topic}
            </h4>
            <LessonOriginBadge lesson={lesson} />
          </div>
          <p className="mt-1 text-sm font-semibold text-ink-muted">
            {style.label}
            {day ? (
              <>
                {lesson.kind === "homework" ? " · здати до " : " · "}
                {formatDueDate(day)}{" "}
                <span
                  className={cn(
                    daysUntil(day) < 0 ? "text-ink-muted" : "text-ink-brand",
                  )}
                >
                  (
                  {lesson.kind === "homework"
                    ? relativeDue(daysUntil(day))
                    : relativeLessonDay(daysUntil(day))}
                  )
                </span>
              </>
            ) : (
              ` · створено ${createdOn}`
            )}
          </p>
        </div>
        {lesson.kind === "homework" && (
          <SubmissionProgress submitted={submitted} expected={studentCount} />
        )}
      </header>
      )}

      {lesson.note && (
        <p className="flex gap-2 rounded-[16px] bg-brand-50 px-4 py-3 text-sm text-ink">
          <MessageSquareText
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-brand-600"
            strokeWidth={2.25}
          />
          <span>
            <span className="font-bold">Завдання для дітей: </span>
            {lesson.note}
          </span>
        </p>
      )}

      <dl className={cn("grid grid-cols-[6rem_1fr] items-start gap-x-4 gap-y-3", !embedded && "border-t-2 border-line pt-5")}>
        <dt className="pt-1 text-sm font-bold text-ink-muted">
          Ігри{" "}
          <span className="font-semibold text-ink-subtle tabular-nums">
            ({lesson.gameIds.length})
          </span>
        </dt>
        <dd>
          <ul className="flex flex-wrap gap-1.5">
            {lesson.gameIds.map((id) => {
              const game = findGame(id);
              const topic =
                game && playsWords(game)
                  ? gameWordGroup(lesson, id)
                  : undefined;
              return game ? (
                <li key={id}>
                  <Badge tone={CATEGORY_TONES[game.category]}>
                    <span>
                      {game.title}
                      {topic && (
                        <span className="font-semibold"> · {topic.title}</span>
                      )}
                    </span>
                  </Badge>
                </li>
              ) : null;
            })}
          </ul>
        </dd>
        <dt className="pt-1 text-sm font-bold text-ink-muted">
          Слова{" "}
          <span className="font-semibold text-ink-subtle tabular-nums">
            ({words.length})
          </span>
        </dt>
        {topics.length > 0 ? (
          <dd className="flex flex-col gap-2">
            <ul className="flex flex-wrap gap-1.5" aria-label="Теми слів">
              {topics.map((topic) => (
                <li key={topic.id}>
                  <button
                    type="button"
                    aria-expanded={openTopicId === topic.id}
                    aria-controls={wordListId}
                    onClick={() =>
                      setOpenTopicId(openTopicId === topic.id ? null : topic.id)
                    }
                    className={cn(
                      "rounded-full border-2 px-3 py-1 text-xs font-bold focus-visible:outline-none focus-visible:shadow-focus",
                      openTopicId === topic.id
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-line-strong bg-surface-card text-ink hover:bg-brand-50",
                    )}
                  >
                    {topic.title}{" "}
                    <span className="tabular-nums">
                      · {topic.words.length}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <ul id={wordListId} className="flex flex-wrap gap-1.5">
              {openTopic?.words.map((word) => (
                <li
                  key={word.term}
                  lang="en"
                  className="rounded-full border-2 border-b-4 border-line-strong bg-surface-card px-2.5 py-0.5 text-xs font-bold text-ink"
                >
                  {word.term}
                </li>
              ))}
            </ul>
          </dd>
        ) : (
          <dd className="flex flex-wrap items-center gap-1.5">
            <ul id={wordListId} className="contents">
              {shownWords.map((word, index) => (
                <li
                  key={`${word}-${index}`}
                  className="rounded-full border-2 border-b-4 border-line-strong bg-surface-card px-2.5 py-0.5 text-xs font-bold text-ink"
                >
                  {word}
                </li>
              ))}
            </ul>
            {hiddenWordCount > 0 && (
              <button
                type="button"
                aria-expanded={showAllWords}
                aria-controls={wordListId}
                onClick={() => setShowAllWords((value) => !value)}
                className="rounded-full bg-surface-muted px-3 py-1 text-xs font-bold text-ink-brand hover:bg-brand-100 focus-visible:outline-none focus-visible:shadow-focus"
              >
                {showAllWords ? "Згорнути" : `Ще ${hiddenWordCount}`}
              </button>
            )}
          </dd>
        )}
        {lesson.grammarTopic && (
          <>
            <dt className="pt-1 text-sm font-bold text-ink-muted">Граматика</dt>
            <dd>
              <Badge tone="lime">{lesson.grammarTopic}</Badge>
            </dd>
          </>
        )}
        {(lesson.materials?.length ?? 0) > 0 && (
          <>
            <dt className="pt-1.5 text-sm font-bold text-ink-muted">
              Матеріали{" "}
              <span className="font-semibold text-ink-subtle tabular-nums">
                ({lesson.materials?.length})
              </span>
            </dt>
            <dd>
              <ul className="flex flex-wrap gap-1.5">
                {lesson.materials?.map((material) => (
                  <li key={material.id} className="max-w-full">
                    <MaterialLink material={material} />
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {(lesson.activities?.length ?? 0) > 0 && (
          <>
            <dt className="pt-1 text-sm font-bold text-ink-muted">Заняття</dt>
            <dd>
              <ul className="flex flex-col gap-1 text-sm text-ink">
                {lesson.activities?.map((activity, index) => (
                  <li key={`${activity}-${index}`} className="flex gap-2">
                    <span aria-hidden="true" className="text-brand-600">
                      •
                    </span>
                    {activity}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
      </dl>

      {lesson.kind === "lesson" && (
        <div className="flex flex-wrap items-center gap-3 rounded-[16px] bg-brand-50 px-4 py-3">
          <Link
            href={`/present/${groupId}/${lesson.id}`}
            target="_blank"
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 font-bold text-white transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
          >
            <MonitorPlay
              aria-hidden="true"
              className="size-5"
              strokeWidth={2.25}
            />
            Показати на уроці
            <span className="sr-only"> (відкриється в новій вкладці)</span>
          </Link>
          <Link
            href={`/present/${groupId}/${lesson.id}?game=flashcards`}
            target="_blank"
            className="inline-flex items-center gap-2 rounded-full border-2 border-brand-600 bg-surface-card px-5 py-2 font-bold text-ink-brand transition-[transform,background-color] hover:bg-brand-100 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
          >
            <span aria-hidden="true">🗂️</span>
            Картки слів
            <span className="sr-only"> (відкриється в новій вкладці)</span>
          </Link>
          <p className="min-w-0 flex-1 text-sm text-ink">
            Відкрийте й покажіть екран у Zoom чи Meet: граєте разом, діти
            підказують відповіді. Скарби тут не видаються.
          </p>
        </div>
      )}

      {lesson.kind === "lesson" && <LessonFeedbackBlock lesson={lesson} />}

      <footer className="flex items-center justify-between gap-4 border-t-2 border-line pt-4 text-sm">
        <span className="flex items-center gap-4">
          <span className="text-ink-subtle">Створено {createdOn}</span>
          <Link
            href={`/teacher/groups/${groupId}/lessons/new?edit=${lesson.id}`}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
          >
            <Pencil aria-hidden="true" className="size-4" strokeWidth={2.25} />
            Редагувати<span className="sr-only">: {lesson.topic}</span>
          </Link>
          <DeleteLessonButton
            lesson={lesson}
            onDeleted={() =>
              document.getElementById("lessons-heading")?.focus()
            }
          />
        </span>
        {lesson.kind === "lesson" ? (
          <Link
            href={`/teacher/groups/${groupId}/lessons/new?from=${lesson.id}&kind=homework`}
            className="inline-flex items-center gap-2 rounded-full bg-lime-200 px-4 py-2 font-bold text-ink transition-[transform,background-color] hover:bg-lime-300 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
          >
            <Backpack
              aria-hidden="true"
              className="size-4"
              strokeWidth={2.25}
            />
            Задати це додому
          </Link>
        ) : (
          <Link
            href="/teacher/inbox"
            className="inline-flex items-center gap-1 font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            Відповіді у «Вхідних» →
          </Link>
        )}
      </footer>
    </article>
  );
};

const relativeLessonDay = (days: number) => {
  if (days < 0) return "вже було";
  return relativeDue(days);
};

type SubmissionProgressProps = { submitted: number; expected: number };

const SubmissionProgress = ({
  submitted,
  expected,
}: SubmissionProgressProps) => (
  <div className="w-44 shrink-0 rounded-[16px] bg-surface-muted px-4 py-3">
    <div className="mb-1.5 flex justify-between text-sm font-bold text-ink">
      <span>Здали</span>
      <span className="tabular-nums">
        {submitted} з {expected}
      </span>
    </div>
    <div
      role="progressbar"
      aria-label="Здали домашнє"
      aria-valuemin={0}
      aria-valuemax={expected}
      aria-valuenow={submitted}
      className="h-2.5 overflow-hidden rounded-full bg-surface-card"
    >
      <div
        className="h-full rounded-full bg-lime-300"
        style={{ width: `${expected ? (submitted / expected) * 100 : 0}%` }}
      />
    </div>
  </div>
);

type StudentsCardProps = { group: Group; onInvite: () => void };

/** «Словник»: the group's words by folders, on a page of their own. */
const DictionaryCard = ({ group }: { group: Group }) => {
  const state = useTeacherState();
  const { dictionary } = groupDictionary(state, group);
  const words = dictionaryWordCount(dictionary);
  const folders = dictionary.folders.length;
  const basePath = `/teacher/groups/${group.id}/dictionary`;
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(folders / FOLDERS_PER_PAGE));
  const shownPage = Math.min(page, pageCount - 1);
  const pageFolders = dictionary.folders.slice(
    shownPage * FOLDERS_PER_PAGE,
    (shownPage + 1) * FOLDERS_PER_PAGE,
  );
  return (
    <section aria-labelledby="dictionary-heading" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 id="dictionary-heading" className="font-display text-2xl font-bold text-ink">
            Словник
          </h2>
          <p className="text-sm text-ink-muted tabular-nums">
            {words > 0
              ? `${words} ${plural(words, "слово", "слова", "слів")} у ${folders} ${plural(folders, "папці", "папках", "папках")}`
              : "Слова за папками: Unit 1, Професії…"}
          </p>
        </div>
        <Link
          href={basePath}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-600 px-5 font-bold text-white transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
        >
          <BookA aria-hidden="true" className="size-5" strokeWidth={2.25} />
          Керувати словником
        </Link>
      </div>
      {folders === 0 ? (
        <p className="rounded-card border-2 border-dashed border-line-strong p-6 text-center text-ink-muted">
          Папки з’являться, щойно будуть уроки або юніти книги зі словами.
        </p>
      ) : (
        <>
        <ul className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
          {pageFolders.map((folder) => (
            <FolderTile
              key={folder.id}
              folder={folder}
              tone={folderTone(dictionary.folders, folder)}
              href={`${basePath}?folder=${encodeURIComponent(folder.id)}`}
              selecting={false}
              picked={false}
              onPick={() => {}}
              menu={null}
            />
          ))}
        </ul>
        {pageCount > 1 && (
          <FolderPagination page={shownPage} pageCount={pageCount} total={folders} onChange={setPage} />
        )}
        </>
      )}
    </section>
  );
};

/** Folder tiles per page in the «Словник» tab: three rows of four on a wide screen. */
const FOLDERS_PER_PAGE = 12;

type FolderPaginationProps = {
  page: number;
  pageCount: number;
  total: number;
  onChange: (page: number) => void;
};

/** «← 1 2 3 →» under the folder tiles, with which folders are shown. */
const FolderPagination = ({ page, pageCount, total, onChange }: FolderPaginationProps) => {
  const first = page * FOLDERS_PER_PAGE + 1;
  const last = Math.min(total, (page + 1) * FOLDERS_PER_PAGE);
  const pageButton =
    "grid size-10 place-items-center rounded-full text-sm font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <nav aria-label="Сторінки папок" className="flex flex-wrap items-center justify-center gap-1">
      <button
        type="button"
        aria-label="Попередня сторінка"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        className={cn(pageButton, "text-brand-700 hover:bg-brand-50")}
      >
        <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
      </button>
      {Array.from({ length: pageCount }, (_, index) => (
        <button
          key={index}
          type="button"
          aria-label={`Сторінка ${index + 1}`}
          aria-current={index === page ? "page" : undefined}
          onClick={() => onChange(index)}
          className={cn(
            pageButton,
            index === page
              ? "bg-brand-600 text-white shadow-[0_3px_0_rgb(0_0_0/0.14)]"
              : "text-ink hover:bg-brand-50",
          )}
        >
          {index + 1}
        </button>
      ))}
      <button
        type="button"
        aria-label="Наступна сторінка"
        disabled={page === pageCount - 1}
        onClick={() => onChange(page + 1)}
        className={cn(pageButton, "text-brand-700 hover:bg-brand-50")}
      >
        <ChevronRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
      </button>
      <p className="basis-full text-center text-xs font-semibold text-ink-muted tabular-nums">
        Папки {first}–{last} з {total}
      </p>
    </nav>
  );
};

/** Avatar rings for students, in turn: brand lilac, lime, pink. */
const STUDENT_RINGS = ["bg-brand-300", "bg-lime-300", "bg-pink-100"];

const StudentsCard = ({ group, onInvite }: StudentsCardProps) => {
  const { students, completions, practices } = useTeacherState();
  const groupStudents = students.filter(
    (student) => student.groupId === group.id,
  );
  const freeSlots = Math.max(group.studentCount - groupStudents.length, 0);

  return (
    <Card className="border-0 bg-transparent p-0">
      <h2 className="font-display text-2xl font-bold text-ink">
        Учні{" "}
        <span className="font-sans text-base font-semibold text-ink-muted tabular-nums [-webkit-text-stroke:0]">
          ({groupStudents.length} / {group.studentCount})
        </span>
      </h2>
      <p className="mt-1 mb-4 text-sm text-ink-muted">
        Натисніть на учня, щоб побачити прогрес, слова й коли грали. Це бачите
        лише ви.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {groupStudents.map((student, index) => {
          const played = [
            ...completions.filter(
              (completion) => completion.studentId === student.id,
            ),
            ...practices.filter(
              (practice) => practice.studentId === student.id,
            ),
          ].map((item) => item.finishedAt);
          const last = played.toSorted().at(-1);
          return (
            <li key={student.id} className="group/student relative">
              <Link
                href={`/teacher/groups/${group.id}/students/${student.id}`}
                className="flex items-center gap-2.5 rounded-[16px] border-2 border-brand-200 bg-white px-3 py-2 transition-[border-color,transform] hover:-translate-y-0.5 hover:border-brand-400 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <span
                  className={cn(
                    "shrink-0 rounded-full p-0.5",
                    STUDENT_RINGS[index % STUDENT_RINGS.length],
                  )}
                >
                  <GroupAvatar avatar={student.avatar} size="sm" className="rounded-full ring-2 ring-white" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-ink">
                    {student.name}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 tabular-nums",
                        played.length > 0
                          ? "bg-lime-200 text-lime-700"
                          : "bg-brand-50 text-ink-muted",
                      )}
                    >
                      {played.length}{" "}
                      {plural(played.length, "гра", "гри", "ігор")}
                    </span>
                    <span className="truncate">
                      {last
                        ? `востаннє ${dateFormatter.format(new Date(last))}`
                        : "ще не грали"}
                    </span>
                  </span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-brand-300"
                  strokeWidth={2.5}
                />
              </Link>
              <span className="absolute -top-2 -right-2 rounded-full bg-white opacity-0 shadow-[0_4px_12px_-4px_rgb(91_33_182/0.4)] transition-opacity group-focus-within/student:opacity-100 group-hover/student:opacity-100 [@media(hover:none)]:opacity-100">
                <DeleteStudentButton student={student} look="icon" />
              </span>
            </li>
          );
        })}
        {Array.from({ length: freeSlots }, (_, index) => (
          <li
            key={`free-${index}`}
            className="flex items-center gap-2.5 rounded-[16px] border-2 border-dashed border-brand-300 bg-white/80 px-3 py-2"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-500">
              <UserRound
                aria-hidden="true"
                className="size-5"
                strokeWidth={2}
              />
            </span>
            <p className="text-sm font-bold text-ink">Чекаємо на учня</p>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={onInvite}
            className="flex h-full w-full items-center justify-center gap-2 rounded-[16px] border-2 border-dashed border-brand-300 bg-white px-3 py-2 font-bold text-brand-700 shadow-[0_12px_26px_-18px_rgb(91_33_182/0.55)] transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
          >
            <UserPlus aria-hidden="true" className="size-5" strokeWidth={2} />
            Запросити учнів
          </button>
        </li>
      </ul>
    </Card>
  );
};

const FEEDBACK_FACES = [
  { emoji: "😊", label: "Подобається" },
  { emoji: "😐", label: "Так собі" },
  { emoji: "☹️", label: "Не подобається" },
];

/** Parents get a personal link per child; the stats fill in once students and parents exist. */
const ParentsCard = ({ studentCount }: { studentCount: number }) => (
  <Card className="border-0 bg-transparent p-0">
    <h2 className="font-display text-xl font-bold text-ink">Батьки</h2>
    <p className="mt-1 mb-4 text-sm text-ink-muted">
      Кожна родина отримає особисте посилання на сторінку своєї дитини: що
      пройдено, чи зроблене домашнє, ваш коментар.
    </p>
    <dl className="mb-4 grid grid-cols-2 gap-2">
      <div className="rounded-[16px] bg-surface-muted px-3 py-2.5">
        <dt className="text-xs font-semibold text-ink-muted">
          Відкрили сторінку
        </dt>
        <dd className="font-display text-xl font-bold text-ink tabular-nums">
          0 / {studentCount}
        </dd>
      </div>
      <div className="rounded-[16px] bg-surface-muted px-3 py-2.5">
        <dt className="text-xs font-semibold text-ink-muted">
          Відгуки за тиждень
        </dt>
        <dd className="flex gap-2 font-bold text-ink tabular-nums">
          {FEEDBACK_FACES.map((face) => (
            <span key={face.emoji}>
              <span aria-hidden="true">{face.emoji}</span>
              <span className="sr-only">{face.label}:</span> 0
            </span>
          ))}
        </dd>
      </div>
    </dl>
    <p className="rounded-[16px] bg-lime-100 px-3 py-2 text-xs font-semibold text-lime-700">
      Посилання для батьків з’являться, щойно учні приєднаються до групи.
    </p>
  </Card>
);

const UNIT_STATUS_STYLES: Record<
  UnitStatus,
  { label: string; icon: typeof Circle | null; pill: string; iconClass: string }
> = {
  done: {
    label: "пройдено",
    icon: CircleCheck,
    pill: "bg-lime-200 text-lime-700 hover:bg-lime-300",
    iconClass: "text-lime-700",
  },
  current: {
    label: "проходимо зараз",
    icon: CircleDot,
    pill: "bg-white text-brand-800 hover:bg-brand-100",
    iconClass: "text-brand-600",
  },
  next: {
    label: "ще не почали",
    icon: null,
    pill: "text-ink-muted hover:bg-white hover:text-brand-700",
    iconClass: "",
  },
};

type CourseProgressProps = {
  group: Group;
  lessons: Lesson[];
  unitContents: Record<string, UnitContent>;
};

/**
 * The «Книга» tab: units as a strip of pill tabs (done lime, now purple, next white), the chosen unit's topics
 * underneath, and the course's grammar folded away at the bottom.
 */
const CourseProgress = ({
  group,
  lessons,
  unitContents,
}: CourseProgressProps) => {
  const { books, feedback } = useTeacherState();
  const [pickedUnitId, setPickedUnitId] = useState<string | null>(null);
  const [view, setView] = useState<"book" | "mine">("book");
  const book = findBook(group.bookId, books);
  if (!book) return null;

  const { heldLessons, sectionDone, sectionPlanned, progressOf, statusOf, doneCount } = courseStatus({
    book,
    lessons,
    unitContents,
    feedback,
  });
  const share = Math.round((doneCount / Math.max(book.units.length, 1)) * 100);
  const heldGrammar = new Set(heldLessons.flatMap(lessonGrammarTitles));
  const selectedId =
    pickedUnitId ??
    book.units.find((unit) => statusOf(unit.id) === "current")?.id ??
    book.units.find((unit) => statusOf(unit.id) === "next")?.id ??
    book.units[0]?.id;
  const selected = book.units.find((unit) => unit.id === selectedId);
  const ownTopics = ownTopicsOf(lessons, heldLessons);
  const mineSelected = view === "mine";
  const viewTab = (active: boolean, activeTone: string) =>
    cn(
      "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition-[background-color,color,box-shadow] focus-visible:outline-none focus-visible:shadow-focus",
      active ? cn(activeTone, "shadow-[0_3px_0_rgb(0_0_0/0.14)]") : "text-ink-muted hover:text-ink",
    );

  return (
    <section
      aria-labelledby="course-heading"
      className="relative"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="course-heading" className="sr-only">
          Теми групи
        </h2>
        <div role="tablist" aria-label="Книга чи мої теми" className="flex items-center gap-1 rounded-full bg-surface-muted p-1">
          <button type="button" role="tab" aria-selected={!mineSelected} onClick={() => setView("book")} className={viewTab(!mineSelected, "bg-brand-600 text-white")}>
            <BookOpen aria-hidden="true" className="size-4" strokeWidth={2.5} />
            {book.title}
          </button>
          <button type="button" role="tab" aria-selected={mineSelected} onClick={() => setView("mine")} className={viewTab(mineSelected, "bg-peach-100 text-peach-700")}>
            <Pencil aria-hidden="true" className="size-4" strokeWidth={2.5} />
            Мої теми
            {ownTopics.length > 0 && (
              <span className={cn("rounded-full px-1.5 text-xs font-bold tabular-nums", mineSelected ? "bg-white/70 text-peach-700" : "bg-peach-100 text-peach-700")}>
                {ownTopics.length}
              </span>
            )}
          </button>
        </div>
        {!mineSelected && (
        <div className="flex items-center gap-2.5 rounded-full bg-lime-300 py-1.5 pr-3.5 pl-2">
          <span
            role="progressbar"
            aria-label="Пройдено юнітів"
            aria-valuemin={0}
            aria-valuemax={book.units.length}
            aria-valuenow={doneCount}
            className="h-2 w-20 overflow-hidden rounded-full bg-white/70"
          >
            <span
              className="block h-full rounded-full bg-lime-700"
              style={{ width: `${share}%` }}
            />
          </span>
          <span className="text-sm font-bold text-lime-700 tabular-nums">
            {doneCount} з {book.units.length} юнітів
          </span>
        </div>
        )}
      </div>

      {!mineSelected && (
      <ul
        role="tablist"
        aria-label="Юніти книги"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        {book.units.map((unit) => {
          const status = statusOf(unit.id);
          const style = UNIT_STATUS_STYLES[status];
          const isSelected = unit.id === selectedId;
          const content = unitContents[unit.id];
          const progress = progressOf(unit.id);
          const share = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
          return (
            <li
              key={unit.id}
              role="presentation"
              className={cn(
                "group/topic relative flex flex-col overflow-hidden rounded-[20px] border-2 bg-white transition-[border-color,transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-18px_rgb(91_33_182/0.55)]",
                isSelected
                  ? "border-brand-600 shadow-[0_5px_0_rgb(0_0_0/0.14)]"
                  : "border-brand-100 hover:border-brand-300",
              )}
            >
              <div className={cn("relative flex h-20 items-center justify-center", UNIT_COVER_TONES[status])}>
                <TopicCoverPicture
                  coverKey={`unit:${unit.id}`}
                  emoji={
                    content?.topic
                      ? coverEmojiFor([content.topic, ...(content.sections ?? []).flatMap((section) => [section.title, ...section.words])])
                      : (unit.title.match(/\d+/)?.[0] ?? "✨")
                  }
                  label={unit.title}
                  small
                />
                {status !== "next" && (
                  <span
                    className={cn(
                      "absolute top-2 right-2 rounded-full px-2 py-0.5 text-xs font-bold",
                      status === "done" ? "bg-lime-200 text-lime-700" : "bg-brand-600 text-white",
                    )}
                  >
                    {status === "done" ? "✓ Пройдено" : "Зараз"}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-1 px-3 py-2.5">
                {content?.topic ? (
                  <>
                    <span className="text-xs font-bold text-ink-muted">{unit.title}</span>
                    <span lang="en" className="truncate font-display font-bold leading-tight text-ink">
                      {content.topic}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-display font-bold leading-tight text-ink">{unit.title}</span>
                    <span className="text-xs font-semibold text-ink-subtle">ще не заповнено</span>
                  </>
                )}
                {progress.total > 0 && (
                  <span className="mt-auto flex items-center gap-2 pt-1">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-50">
                      <span
                        className={cn("block h-full rounded-full", status === "done" ? "bg-lime-500" : "bg-brand-500")}
                        style={{ width: `${share}%` }}
                      />
                    </span>
                    <span className="text-xs font-bold text-ink-muted tabular-nums">
                      {progress.done}/{progress.total}
                    </span>
                  </span>
                )}
              </div>
              <button
                type="button"
                role="tab"
                id={`unit-tab-${unit.id}`}
                aria-selected={isSelected}
                aria-controls="unit-panel"
                onClick={() => setPickedUnitId(unit.id)}
                className="absolute inset-0 rounded-[18px] focus-visible:outline-none focus-visible:shadow-focus"
              >
                <span className="sr-only">
                  {unit.title}
                  {content?.topic ? `: ${content.topic}` : ""}, {style.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      )}

      {mineSelected && <MyTopics groupId={group.id} topics={ownTopics} />}

      {selected && !mineSelected && (
        <UnitTopics
          groupId={group.id}
          bookId={book.id}
          unitId={selected.id}
          unitTitle={selected.title}
          content={unitContents[selected.id]}
          progress={progressOf(selected.id)}
          isDone={(code) => sectionDone(selected.id, code)}
          isPlanned={(code) => sectionPlanned(selected.id, code)}
          heldGrammar={heldGrammar}
        />
      )}
    </section>
  );
};

type OwnTopic = {
  title: string;
  /** The newest lesson or homework on the topic: new ones are copied from it. */
  latest: Lesson;
  /** Every lesson and homework on the topic, newest first. */
  items: Lesson[];
  lessonCount: number;
  homeworkCount: number;
  words: string[];
  grammar: string[];
  held: boolean;
};

/** The teacher's own lessons and homework (no book unit), one entry per topic, newest first. */
const ownTopicsOf = (lessons: Lesson[], heldLessons: Lesson[]): OwnTopic[] => {
  const byTitle = new Map<string, Lesson[]>();
  for (const lesson of lessons) {
    if (lesson.unitId) continue;
    const key = lesson.topic.trim().toLowerCase();
    byTitle.set(key, [...(byTitle.get(key) ?? []), lesson]);
  }
  return [...byTitle.values()]
    .map((items) => {
      const sorted = items.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
      const latest = sorted[0];
      return {
        title: latest.topic,
        latest,
        items: sorted,
        lessonCount: items.filter((item) => item.kind === "lesson").length,
        homeworkCount: items.filter((item) => item.kind === "homework").length,
        words: [...new Set(items.flatMap((item) => item.words.map((word) => word.split("—")[0]?.trim() ?? word)))],
        grammar: [...new Set(items.flatMap(lessonGrammarTitles))],
        // Own topics may be homework only: a homework whose deadline passed counts as covered too.
        held: items.some(
          (item) =>
            heldLessons.includes(item) ||
            (item.kind === "homework" && item.dueDate !== null && daysUntil(item.dueDate) < 0),
        ),
      };
    })
    .toSorted((a, b) => b.latest.createdAt.localeCompare(a.latest.createdAt));
};

/** A unit card's cover by status: done lime, now lilac, not started beige. */
const UNIT_COVER_TONES: Record<UnitStatus, string> = {
  done: "bg-[linear-gradient(135deg,#d9f99d_0%,#f7fee7_100%)]",
  current: "bg-[linear-gradient(135deg,#e4cbff_0%,#f3ebfe_100%)]",
  next: "bg-surface-muted",
};

/** Cover backgrounds in turn: lilac, lime, peach. */
const TOPIC_COVER_TONES = [
  "bg-[linear-gradient(135deg,#e4cbff_0%,#f3ebfe_100%)]",
  "bg-[linear-gradient(135deg,#d9f99d_0%,#f7fee7_100%)]",
  "bg-[linear-gradient(135deg,#ffd8bd_0%,#ffe8d6_100%)]",
];

const COVER_SIDE = 900;

/** The card's cover: the teacher's own picture if she put one, otherwise an emoji sticker; she can change it on hover. */
type CoverPictureProps = {
  /** Key in `topicCovers`: the own topic's title, or `unit:<id>` for a book unit. */
  coverKey: string;
  emoji: string;
  /** Read out with the buttons: «для теми …». */
  label: string;
  small?: boolean;
};

const TopicCoverPicture = ({ coverKey, emoji, label, small = false }: CoverPictureProps) => {
  const { topicCovers } = useTeacherState();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const photoId = topicCovers?.[topicCoverKey(coverKey)];

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const id = await savePhoto(await shrinkPhoto(file, COVER_SIDE));
      setTopicCover(coverKey, id);
      if (photoId) void deletePhoto(photoId);
    } finally {
      setBusy(false);
    }
  };
  const remove = () => {
    setTopicCover(coverKey, null);
    if (photoId) void deletePhoto(photoId);
  };

  return (
    <>
      {photoId ? (
        <HomeworkPhoto photoId={photoId} alt="" className="absolute inset-0 size-full" />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "grid -rotate-6 place-items-center bg-white shadow-[0_5px_0_rgb(0_0_0/0.14)] transition-transform group-hover/topic:rotate-3",
            small ? "size-11 rounded-[14px] text-2xl" : "size-16 rounded-[20px] text-4xl",
          )}
        >
          {emoji}
        </span>
      )}
      <span className="absolute top-2 left-2 z-10 flex gap-1.5 opacity-0 transition-opacity group-focus-within/topic:opacity-100 group-hover/topic:opacity-100 [@media(hover:none)]:opacity-100">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-brand-700 shadow-[0_3px_0_rgb(0_0_0/0.14)] backdrop-blur transition-colors hover:bg-white focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-60"
        >
          <ImagePlus aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
          {busy ? "…" : small ? null : photoId ? "Змінити" : "Обкладинка"}
          <span className="sr-only">{photoId ? "Змінити обкладинку" : "Поставити обкладинку"} для {label}</span>
        </button>
        {photoId && (
          <button
            type="button"
            onClick={remove}
            className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-ink-muted shadow-[0_3px_0_rgb(0_0_0/0.14)] backdrop-blur transition-colors hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            {small ? "×" : "Прибрати"}
            <span className="sr-only"> обкладинку для {label}</span>
          </button>
        )}
      </span>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </>
  );
};

/** «Мої теми»: what the teacher made herself, as cards with a picture cover; show, lesson and homework buttons under the text. */
const MyTopics = ({ groupId, topics }: { groupId: string; topics: OwnTopic[] }) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = topics.find((topic) => topic.latest.id === openId);
  return (
  <div className="mt-2">
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <p className="text-sm font-semibold text-ink-muted">Уроки й домашні, які ви склали самі, не з книги.</p>
      <Link
        href={`/teacher/groups/${groupId}/lessons/new?kind=lesson`}
        className="text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
      >
        + Нова тема
      </Link>
    </div>
    {topics.length === 0 ? (
      <p className="rounded-[18px] bg-peach-100/60 px-4 py-3 text-sm text-ink-muted">
        Тут з’являться уроки й домашні, які ви склали самі, не з книги.
      </p>
    ) : (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {topics.map((topic, index) => {
          const status = TOPIC_STATUS[topic.held ? "done" : "working"];
          const fromHref = (kind: LessonKind) =>
            `/teacher/groups/${groupId}/lessons/new?from=${topic.latest.id}&kind=${kind}`;
          // The newest lesson of the topic goes on the class screen (homework has no slides).
          const showLesson = topic.items.find((item) => item.kind === "lesson");
          const counts = [
            topic.lessonCount > 0 && `${topic.lessonCount} ${plural(topic.lessonCount, "урок", "уроки", "уроків")}`,
            topic.homeworkCount > 0 &&
              `${topic.homeworkCount} ${plural(topic.homeworkCount, "домашнє", "домашні", "домашніх")}`,
          ].filter(Boolean);
          return (
            <li
              key={topic.latest.id}
              className="group/topic relative flex cursor-pointer flex-col overflow-hidden rounded-[22px] border-2 border-peach-100 bg-white transition-[border-color,box-shadow] duration-200 focus-within:border-peach-700/30 hover:border-peach-700/30 hover:shadow-[0_10px_24px_-16px_rgb(91_33_182/0.45)]"
            >
              <div className={cn("relative flex h-28 items-center justify-center", TOPIC_COVER_TONES[index % TOPIC_COVER_TONES.length])}>
                <TopicCoverPicture
                  coverKey={topic.title}
                  emoji={coverEmojiFor([topic.title, ...topic.words])}
                  label={`теми ${topic.title}`}
                />
                <span className={cn("absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-xs font-bold", status.badge)}>
                  {topic.held ? "✓ " : ""}
                  {status.label}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <span lang="en" className="truncate font-display text-lg leading-tight font-bold text-ink">
                  {topic.title}
                </span>
                {topic.words.length > 0 && (
                  <span lang="en" className="flex flex-wrap gap-1">
                    {topic.words.slice(0, WORDS_SHOWN).map((word) => (
                      <span key={word} className="rounded-full border-2 border-line px-2 py-0.5 text-xs font-bold text-ink">
                        {word}
                      </span>
                    ))}
                    {topic.words.length > WORDS_SHOWN && (
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                        +{topic.words.length - WORDS_SHOWN}
                      </span>
                    )}
                  </span>
                )}
                {topic.grammar.length > 0 && (
                  <span lang="en" className="truncate text-sm font-semibold text-brand-700">
                    {topic.grammar.join(" · ")}
                  </span>
                )}
                <span className="mt-auto pt-1 text-xs font-semibold text-ink-muted">{counts.join(" · ")}</span>
              </div>
              {/* Always on view, under the text: on hover nothing slides over the grammar line. */}
              <div className="relative z-10 grid grid-cols-2 gap-2.5 px-4 pb-4">
                {showLesson && (
                  <Link
                    href={`/present/${groupId}/${showLesson.id}`}
                    target="_blank"
                    className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-full bg-brand-50 px-4 text-base font-bold text-brand-700 transition-[transform,background-color] hover:bg-brand-100 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96]"
                  >
                    <MonitorPlay aria-hidden="true" className="size-5" strokeWidth={2.5} />
                    Показати класу
                    <span className="sr-only"> тему {topic.title} класу (відкриється в новій вкладці)</span>
                  </Link>
                )}
                <Link
                  href={fromHref("lesson")}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-brand-600 px-4 text-base font-bold text-white shadow-[0_3px_0_var(--color-brand-800)] transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96]"
                >
                  <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
                  Урок
                  <span className="sr-only"> з теми {topic.title}</span>
                </Link>
                <Link
                  href={fromHref("homework")}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-lime-500 px-4 text-base font-bold text-ink shadow-[0_3px_0_rgb(77_90_12/0.35)] transition-[transform,background-color] hover:bg-lime-400 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96]"
                >
                  <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
                  Домашнє
                  <span className="sr-only"> з теми {topic.title}</span>
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setOpenId(topic.latest.id)}
                className="absolute inset-0 rounded-[20px] focus-visible:outline-none focus-visible:shadow-focus"
              >
                <span className="sr-only">Відкрити тему {topic.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    )}
    {opened && (
      <OwnTopicDialog groupId={groupId} topic={opened} onClose={() => setOpenId(null)} />
    )}
  </div>
  );
};

/** A word as stored («kitchen — кухня»): the English part, which tells two entries apart. */
const englishOf = (word: string) => (word.split("—")[0] ?? word).trim().toLowerCase();

/** All of an own topic in one window: rename it, see and edit every word, open its lessons. */
const OwnTopicDialog = ({
  groupId,
  topic,
  onClose,
}: {
  groupId: string;
  topic: OwnTopic;
  onClose: () => void;
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { topicCovers } = useTeacherState();
  const [title, setTitle] = useState(topic.title);
  const [term, setTerm] = useState("");
  const [translation, setTranslation] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const words = [
    ...new Map(
      topic.items.flatMap((item) => item.words).map((word) => [englishOf(word), word]),
    ).values(),
  ];

  const rename = () => {
    const next = title.trim();
    if (!next || next === topic.title) {
      setTitle(topic.title);
      return;
    }
    topic.items.forEach((item) => updateLesson(item.id, { ...item, topic: next }));
    const photoId = topicCovers?.[topicCoverKey(topic.title)];
    if (photoId) {
      setTopicCover(next, photoId);
      setTopicCover(topic.title, null);
    }
  };
  const removeWord = (word: string) => {
    const key = englishOf(word);
    topic.items.forEach((item) => {
      if (!item.words.some((entry) => englishOf(entry) === key)) return;
      updateLesson(item.id, { ...item, words: item.words.filter((entry) => englishOf(entry) !== key) });
    });
  };
  const addWord = () => {
    const english = term.trim();
    if (!english || words.some((word) => englishOf(word) === english.toLowerCase())) return;
    const entry = translation.trim() ? `${english} — ${translation.trim()}` : english;
    updateLesson(topic.latest.id, { ...topic.latest, words: [...topic.latest.words, entry] });
    setTerm("");
    setTranslation("");
  };
  const fieldClass =
    "h-9 min-w-0 rounded-full border-2 border-brand-200 bg-white px-3 text-sm font-semibold text-ink placeholder:text-ink-subtle focus:border-brand-500 focus:outline-none";

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={`Тема ${topic.title}`}
      className="m-auto max-h-[calc(100dvh-3rem)] w-[min(44rem,calc(100vw-2rem))] max-w-none overflow-y-auto rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start gap-3">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs font-bold tracking-wide text-ink-muted uppercase">Назва теми</span>
            <input
              lang="en"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={rename}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              className="w-full rounded-[14px] border-2 border-transparent bg-transparent px-2 py-1 -ml-2 font-display text-2xl font-bold text-ink hover:border-brand-200 focus:border-brand-500 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
            <span className="sr-only">Закрити</span>
          </button>
        </div>

        <section aria-labelledby="own-topic-words">
          <h3 id="own-topic-words" className="mb-2 text-sm font-bold text-ink">
            Слова <span className="font-semibold text-ink-subtle tabular-nums">({words.length})</span>
          </h3>
          {words.length === 0 ? (
            <p className="text-sm text-ink-muted">Слів ще немає.</p>
          ) : (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {words.map((word) => {
                const [english, ukrainian] = word.split("—").map((part) => part.trim());
                return (
                  <li
                    key={word}
                    className="group/word flex items-center gap-2 rounded-[14px] border-2 border-brand-100 bg-white py-1.5 pr-1.5 pl-3"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">
                      <span lang="en" className="font-bold text-ink">{english}</span>
                      {ukrainian && <span className="text-ink-muted"> — {ukrainian}</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeWord(word)}
                      className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-subtle opacity-0 transition-opacity hover:bg-surface-muted hover:text-ink focus-visible:opacity-100 focus-visible:outline-none focus-visible:shadow-focus group-hover/word:opacity-100 [@media(hover:none)]:opacity-100"
                    >
                      <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
                      <span className="sr-only">Прибрати слово {english}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              addWord();
            }}
            className="mt-3 flex flex-wrap items-center gap-2"
          >
            <input
              lang="en"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Нове слово"
              aria-label="Нове слово англійською"
              className={cn(fieldClass, "flex-1")}
            />
            <input
              value={translation}
              onChange={(event) => setTranslation(event.target.value)}
              placeholder="Переклад"
              aria-label="Переклад"
              className={cn(fieldClass, "flex-1")}
            />
            <button
              type="submit"
              className="flex h-9 items-center gap-1 rounded-full bg-brand-600 px-4 text-sm font-bold text-white shadow-[0_5px_0_rgb(0_0_0/0.14)] transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96]"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
              Додати
            </button>
          </form>
          <p className="mt-1.5 text-xs text-ink-muted">Нове слово додається в найновіший урок чи домашнє цієї теми.</p>
        </section>

        {topic.grammar.length > 0 && (
          <section aria-labelledby="own-topic-grammar">
            <h3 id="own-topic-grammar" className="mb-2 text-sm font-bold text-ink">Граматика</h3>
            <span className="flex flex-wrap gap-1.5">
              {topic.grammar.map((rule) => (
                <span key={rule} lang="en" className="rounded-full bg-lime-100 px-3 py-1 text-sm font-bold text-lime-700">
                  {rule}
                </span>
              ))}
            </span>
          </section>
        )}

        <section aria-labelledby="own-topic-lessons">
          <h3 id="own-topic-lessons" className="mb-2 text-sm font-bold text-ink">Уроки й домашні</h3>
          <ul className="flex flex-col gap-1.5">
            {topic.items.map((item) => {
              const day = lessonDay(item);
              return (
                <li key={item.id} className="flex items-center gap-2">
                  <Link
                    href={`/teacher/groups/${groupId}/lessons/new?edit=${item.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] bg-surface-muted px-3 py-2 text-sm transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-bold",
                        item.kind === "lesson" ? "bg-brand-100 text-brand-700" : "bg-lime-300 text-lime-700",
                      )}
                    >
                      {item.kind === "lesson" ? "Урок" : "Домашнє"}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold text-ink">
                      {day ? formatDueDate(day) : "без дати"} · {item.gameIds.length}{" "}
                      {plural(item.gameIds.length, "гра", "гри", "ігор")} · {item.words.length}{" "}
                      {plural(item.words.length, "слово", "слова", "слів")}
                    </span>
                    <Pencil aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" strokeWidth={2.25} />
                    <span className="sr-only">Редагувати</span>
                  </Link>
                  {item.kind === "lesson" && (
                    <Link
                      href={`/present/${groupId}/${item.id}`}
                      target="_blank"
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 text-sm font-bold text-white transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
                    >
                      <MonitorPlay aria-hidden="true" className="size-4" strokeWidth={2.5} />
                      Показати
                      <span className="sr-only"> урок {day ? formatDueDate(day) : ""} (відкриється в новій вкладці)</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </dialog>
  );
};

const lessonGrammarTitles = (lesson: Lesson) =>
  (lesson.grammarTopic ?? "")
    .split(" · ")
    .map((title) => title.trim())
    .filter(Boolean);

type UnitTopicsProps = {
  groupId: string;
  bookId: string;
  unitId: string;
  unitTitle: string;
  content?: UnitContent;
  progress: { done: number; total: number };
  isDone: (code: string) => boolean;
  isPlanned: (code: string) => boolean;
  /** Grammar titles of held lessons: a unit's grammar counts as covered once any lesson took it. */
  heldGrammar: Set<string>;
};

const WORDS_SHOWN = 4;

const TOPIC_STATUS = {
  done: {
    label: "Пройдено",
    code: "bg-lime-200 text-lime-700",
    badge: "bg-lime-200 text-lime-700",
  },
  working: {
    label: "В роботі",
    code: "bg-brand-600 text-white",
    badge: "bg-brand-100 text-brand-700",
  },
  new: {
    label: "Ще не проходили",
    code: "bg-brand-50 text-brand-700",
    badge: "bg-brand-50 text-ink-muted",
  },
} as const;

/** The chosen unit's lessons 1.1, 1.2…: what's covered, what's next; lesson and homework buttons show on hover or focus. */
const UnitTopics = ({
  groupId,
  bookId,
  unitId,
  unitTitle,
  content,
  progress,
  isDone,
  isPlanned,
  heldGrammar,
}: UnitTopicsProps) => {
  const sections = content?.sections ?? [];
  const grammar = unitGrammars(content);
  const sectionGrammar = [
    ...new Set(sections.map((section) => section.grammar ?? "").filter(Boolean)),
  ].filter((title) => !grammar.some((block) => block.title === title));
  return (
    <div
      role="tabpanel"
      id="unit-panel"
      aria-labelledby={`unit-tab-${unitId}`}
      className="mt-6"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-display text-lg font-bold text-ink">
          {unitTitle}
          {content?.topic && (
            <span lang="en" className="text-brand-700">
              {" "}
              · {content.topic}
            </span>
          )}
          {progress.total > 0 && (
            <span className="ml-2 font-sans text-sm font-semibold text-ink-muted tabular-nums">
              тем пройдено {progress.done} з {progress.total}
            </span>
          )}
        </h3>
        <Link
          href={`/teacher/units/${unitId}`}
          className="text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
        >
          Відкрити юніт →
        </Link>
      </div>
      {sections.length === 0 && grammar.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-brand-50/70 px-5 py-4">
          <p className="text-sm text-ink-muted">
            <span className="block font-bold text-ink">Тем ще немає</span>
            Заповніть юніт з PDF, і тут з’являться теми 1.1, 1.2…
          </p>
          <Link
            href={`/teacher/books/${bookId}`}
            className="flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-[0_5px_0_rgb(0_0_0/0.14)] transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96]"
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
            Заповнити з PDF
          </Link>
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0">
        <p className="mb-2 text-xs font-bold tracking-wide text-ink-muted uppercase">Теми</p>
        {sections.length === 0 ? (
          <p className="rounded-[18px] bg-brand-50/70 px-4 py-3 text-sm text-ink-muted">
            Тем ще немає: додайте їх у юніті.
          </p>
        ) : (
        <ul className="flex flex-col gap-2">
          {sections.map((section) => {
            const status =
              TOPIC_STATUS[
                isDone(section.code)
                  ? "done"
                  : isPlanned(section.code)
                    ? "working"
                    : "new"
              ];
            const extraWords = section.words.length - WORDS_SHOWN;
            const createHref = (kind: "lesson" | "homework") =>
              `/teacher/groups/${groupId}/lessons/new?kind=${kind}&unit=${unitId}&section=${section.id}`;
            return (
              <li
                key={section.id}
                className="group/topic relative flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] border-2 border-brand-100 bg-white py-2.5 pr-4 pl-2.5 transition-[border-color,box-shadow] focus-within:border-brand-300 focus-within:shadow-[0_8px_20px_-14px_rgb(91_33_182/0.5)] hover:border-brand-300 hover:shadow-[0_8px_20px_-14px_rgb(91_33_182/0.5)]"
              >
                <span
                  className={cn(
                    "grid h-10 w-12 shrink-0 place-items-center rounded-[12px] font-display font-bold tabular-nums",
                    status.code,
                  )}
                >
                  {section.code}
                </span>
                <span className="min-w-0 flex-1">
                  <span lang="en" className="block truncate font-bold text-ink">
                    {section.title || "Без назви"}
                  </span>
                  <span className="block truncate text-sm text-ink-muted">
                    {section.words.length > 0 ? (
                      <>
                        <span lang="en">
                          {section.words.slice(0, WORDS_SHOWN).join(", ")}
                        </span>
                        {extraWords > 0 && ` +${extraWords}`}
                      </>
                    ) : (
                      "Слів у темі ще немає"
                    )}
                    {section.grammar && (
                      <>
                        {" · "}
                        <span lang="en" className="text-brand-700">
                          {section.grammar}
                        </span>
                      </>
                    )}
                  </span>
                </span>
                <span
                  className={cn(
                    "hidden shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold sm:inline",
                    status.badge,
                  )}
                >
                  {status.label}
                </span>
                <span className="absolute inset-y-0 right-0 flex items-center gap-2 rounded-r-[16px] bg-gradient-to-l from-white from-75% to-transparent pr-3 pl-10 opacity-0 transition-opacity duration-150 group-focus-within/topic:opacity-100 group-hover/topic:opacity-100 [@media(hover:none)]:static [@media(hover:none)]:basis-full [@media(hover:none)]:bg-none [@media(hover:none)]:p-0 [@media(hover:none)]:pl-16 [@media(hover:none)]:opacity-100">
                  <Link
                    href={createHref("lesson")}
                    className="flex items-center gap-1 rounded-full bg-brand-600 px-3.5 py-1.5 text-sm font-bold text-white transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96]"
                  >
                    <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
                    Урок
                    <span className="sr-only"> з теми {section.code}</span>
                  </Link>
                  <Link
                    href={createHref("homework")}
                    className="flex items-center gap-1 rounded-full bg-lime-500 px-3.5 py-1.5 text-sm font-bold text-ink transition-[transform,background-color] hover:bg-lime-400 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96]"
                  >
                    <Plus aria-hidden="true" className="size-4" strokeWidth={3} />
                    Домашнє
                    <span className="sr-only"> з теми {section.code}</span>
                  </Link>
                </span>
              </li>
            );
          })}
        </ul>
        )}
        {sections.length > 0 && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
            <span aria-hidden="true" className="relative inline-block size-4">
              <Snowflake className="inset-0 size-4 text-brand-400" />
            </span>
            Наведіть на тему, щоб створити урок або домашнє: слова й граматика підтягнуться самі.
          </p>
        )}
        </div>
        <UnitGrammar blocks={grammar} extraTitles={sectionGrammar} held={heldGrammar} />
        </div>
      )}
    </div>
  );
};

type UnitGrammarProps = {
  blocks: GrammarBlock[];
  /** Grammar named only in the contents (a topic row), with no rule written yet. */
  extraTitles: string[];
  held: Set<string>;
};

/** The unit's grammar beside its topics: each rule in a line, ticked once a held lesson covered it. */
const UnitGrammar = ({ blocks, extraTitles, held }: UnitGrammarProps) => {
  const items = [
    ...blocks.map((block) => ({ title: block.title, rule: block.rule })),
    ...extraTitles.map((title) => ({ title, rule: "" })),
  ];
  return (
    <aside aria-labelledby="unit-grammar-heading" className="rounded-[20px] bg-brand-50 p-3">
      <p
        id="unit-grammar-heading"
        className="mb-2 px-1 text-xs font-bold tracking-wide text-brand-700 uppercase"
      >
        Граматика юніту
      </p>
      {items.length === 0 ? (
        <p className="px-1 pb-1 text-sm text-ink-muted">Граматику ще не додано.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const done = held.has(item.title);
            return (
              <li key={item.title} className="rounded-[14px] bg-white px-3 py-2.5">
                <span className="flex items-start justify-between gap-2">
                  <span lang="en" className="font-bold text-brand-800">
                    {item.title}
                  </span>
                  {done && (
                    <span className="shrink-0 rounded-full bg-lime-200 px-2 py-0.5 text-xs font-bold text-lime-700">
                      ✓ пройдено
                    </span>
                  )}
                </span>
                {item.rule && (
                  <span className="mt-0.5 line-clamp-2 block text-sm text-ink-muted">{item.rule}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
};
