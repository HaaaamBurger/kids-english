"use client";

import {
  Backpack,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleDot,
  Circle,
  Copy,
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
import { Squiggle } from "@/components/squiggle";
import { GroupAvatar } from "@/components/group-avatar";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { LessonOriginBadge } from "@/components/lesson-origin-badge";
import { gameWordGroup, groupLessonWords, playsWords } from "@/lib/word-groups";
import { dictionaryWordCount, groupDictionary } from "@/lib/group-dictionary";
import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";
import { bookTitle, findBook } from "@/lib/catalog/books";
import { findGame, type GameCategory } from "@/lib/catalog/games";
import { MaterialLink } from "@/components/material-link";
import { cn } from "@/lib/cn";
import { daysUntil, formatDueDate, relativeDue } from "@/lib/due-date";
import { describeSchedule, formatSchedule, meetingLabel } from "@/lib/schedule";
import {
  finishedCount,
  syncGroupTopics,
  useIsClient,
  useTeacherState,
  type Group,
  type Lesson,
  type LessonKind,
  type UnitContent,
  unitGrammars,
} from "@/lib/teacher-store";
import { AvatarDialog } from "./avatar-dialog";
import { courseStatus, type UnitStatus } from "./course-status";
import { DeleteLessonButton } from "./delete-lesson-button";
import { DeleteStudentButton } from "./delete-student-button";
import { GroupOverview } from "./group-overview";
import { GroupRail } from "./group-rail";
import { InviteDialog } from "./invite-dialog";
import { LessonFeedbackBlock } from "./lesson-feedback";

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
  const bookProgress =
    book && course
      ? {
          title: book.title,
          done: course.doneCount,
          total: book.units.length,
          currentUnit: course.currentUnit
            ? [course.currentUnit.title, unitContents[course.currentUnit.id]?.topic].filter(Boolean).join(" · ")
            : undefined,
        }
      : null;
  const counts: Partial<Record<TabId, number>> = {
    lessons: groupLessons.filter((lesson) => lesson.kind === "lesson").length,
    homework: groupLessons.filter((lesson) => lesson.kind === "homework").length,
  };

  return (
    <div className="flex items-start gap-6">
      <GroupRail groups={groups} activeId={group.id} />
      <div className="min-w-0 flex-1">
        <GroupHero
          group={group}
          book={bookProgress}
          unitStatuses={book && course ? book.units.map((unit) => course.statusOf(unit.id)) : []}
          onInvite={openInvite}
          onChangeAvatar={() => avatarDialogRef.current?.showModal()}
        />

        <nav aria-label="Розділи групи" className="mb-6 flex flex-wrap gap-1 rounded-full border-2 border-line bg-surface-card p-1.5">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => openTab(item.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-2 font-bold transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                tab === item.id ? "bg-ink text-white" : "text-ink-muted hover:bg-surface-muted hover:text-ink",
              )}
            >
              {item.label}
              {counts[item.id] !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-2 text-xs tabular-nums",
                    tab === item.id ? "bg-white/20" : "bg-surface-muted",
                  )}
                >
                  {counts[item.id]}
                </span>
              )}
            </button>
          ))}
        </nav>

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
  unitStatuses: UnitStatus[];
  onInvite: () => void;
  onChangeAvatar: () => void;
};

/** The group's card: who they are, where they are in the book, and the two main actions. */
const GroupHero = ({ group, book, unitStatuses, onInvite, onChangeAvatar }: GroupHeroProps) => {
  const { books } = useTeacherState();
  const schedule = formatSchedule(group);
  const scheduleForReaders = describeSchedule(group);

  return (
    <section className="relative mb-5 overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 p-7 text-white">
      <span aria-hidden="true" className="absolute -top-24 -left-16 size-72 rounded-full bg-brand-400/40 blur-3xl" />
      <span aria-hidden="true" className="absolute -right-10 -bottom-24 size-72 rounded-full bg-pink-100/20 blur-3xl" />
      <Squiggle variant="loop" className="top-4 right-72 w-40 text-white/10" />
      <button
        type="button"
        onClick={onInvite}
        aria-label="Поділитися: запросити учнів"
        title="Запросити учнів"
        className="absolute top-5 right-[4.5rem] z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition-[transform,background-color] hover:bg-white/25 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.95]"
      >
        <Share2 aria-hidden="true" className="size-5" strokeWidth={2.25} />
      </button>
      <Link
        href={`/teacher/groups/${group.id}/edit`}
        aria-label="Налаштування групи"
        className="absolute top-5 right-5 z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition-[transform,background-color] hover:bg-white/25 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.95]"
      >
        <Settings aria-hidden="true" className="size-5" strokeWidth={2.25} />
      </Link>

      <div className="relative grid grid-cols-[minmax(0,1fr)_minmax(0,22rem)] items-end gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onChangeAvatar}
              aria-label="Змінити фото групи"
              className="group/avatar relative shrink-0 cursor-pointer rounded-[22px] ring-4 ring-white/25 focus-visible:outline-none focus-visible:shadow-focus"
            >
              <GroupAvatar avatar={group.avatar} size="lg" />
              <span
                aria-hidden="true"
                className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-white text-ink transition-transform group-hover/avatar:scale-110"
              >
                <Pencil className="size-3.5" strokeWidth={2.5} />
              </span>
            </button>
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-bold">
                  {group.currentLevel} → {group.targetLevel}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-bold">
                  {bookTitle(group.bookId, group.customBookTitle, books)}
                </span>
              </div>
              <h1 className="pr-14 font-display text-4xl font-bold text-balance">{group.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-2 font-semibold text-brand-100">
                <CalendarDays aria-hidden="true" className="size-5" strokeWidth={2.25} />
                {schedule ? (
                  <>
                    <span aria-hidden="true">{schedule}</span>
                    <span className="sr-only">Заняття: {scheduleForReaders}</span>
                  </>
                ) : (
                  <Link
                    href={`/teacher/groups/${group.id}/edit`}
                    className="text-white underline underline-offset-4"
                  >
                    Додати розклад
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
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 font-bold text-ink transition-transform hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
            >
              <Presentation aria-hidden="true" className="size-5 text-brand-600" strokeWidth={2.25} />
              Новий урок
            </Link>
            <Link
              href={`/teacher/groups/${group.id}/lessons/new?kind=homework`}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-lime-300 px-5 font-bold text-ink transition-transform hover:bg-lime-200 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
            >
              <Backpack aria-hidden="true" className="size-5" strokeWidth={2.25} />
              Нове домашнє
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

        <div className="rounded-[1.75rem] bg-white/12 p-5 ring-1 ring-white/20 backdrop-blur-sm">
          {book ? (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-bold">Прогрес по книзі</span>
                <span className="font-display text-3xl font-bold tabular-nums">
                  {book.total > 0 ? Math.round((book.done / book.total) * 100) : 0}%
                </span>
              </div>
              <ol
                aria-label={`Пройдено ${book.done} з ${book.total} юнітів`}
                className="mt-3 flex gap-1"
              >
                {unitStatuses.map((status, index) => (
                  <li
                    key={index}
                    className={cn(
                      "h-3 flex-1 rounded-full",
                      status === "done" && "bg-lime-300",
                      status === "current" && "animate-pulse bg-white",
                      status === "next" && "bg-white/20",
                    )}
                  />
                ))}
              </ol>
              <p className="mt-2 text-sm font-semibold text-brand-100">
                {book.done} з {book.total} юнітів
                {book.currentUnit && (
                  <>
                    {" · "}
                    <span className="text-white">зараз {book.currentUnit}</span>
                  </>
                )}
              </p>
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

/** Upcoming lessons (or homework) as bright rows, past ones grey below; a row opens into the full card. */
const LessonsSection = ({ group, lessons, kind }: LessonsSectionProps) => {
  const items = lessons.filter((lesson) => lesson.kind === kind);
  const upcoming = items
    .filter((lesson) => !isPast(lesson))
    .toSorted((a, b) => (lessonDay(a) ?? "9999").localeCompare(lessonDay(b) ?? "9999"));
  const past = items
    .filter(isPast)
    .toSorted((a, b) => (lessonDay(b) ?? "").localeCompare(lessonDay(a) ?? ""));
  const isLesson = kind === "lesson";

  return (
    <section aria-labelledby="lessons-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2
          id="lessons-heading"
          tabIndex={-1}
          className="font-display text-2xl font-bold text-ink focus:outline-none"
        >
          {isLesson ? "Уроки" : "Домашні"}
        </h2>
        <Link
          href={`/teacher/groups/${group.id}/lessons/new?kind=${kind}`}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-full px-5 font-bold transition-transform focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
            isLesson ? "bg-brand-600 text-white hover:bg-brand-700" : "bg-lime-300 text-ink hover:bg-lime-200",
          )}
        >
          <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
          {isLesson ? "Новий урок" : "Нове домашнє"}
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyLessons kind={kind} />
      ) : (
        <>
          {upcoming.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {upcoming.map((lesson) => (
                <li key={lesson.id}>
                  <LessonRow lesson={lesson} group={group} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-card border-2 border-dashed border-line-strong p-5 text-center text-ink-muted">
              {isLesson ? "Наступний урок ще не створено." : "Відкритих домашніх немає."}
            </p>
          )}
          {past.length > 0 && (
            <details className="group/past mt-2" open={upcoming.length === 0}>
              <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-full px-2 py-1 text-sm font-bold tracking-wide text-ink-muted uppercase focus-visible:outline-none focus-visible:shadow-focus [&::-webkit-details-marker]:hidden">
                <ChevronRight aria-hidden="true" className="size-4 transition-transform group-open/past:rotate-90" strokeWidth={2.5} />
                Минулі
                <span className="rounded-full bg-surface-card px-2 py-0.5 text-xs tabular-nums">{past.length}</span>
              </summary>
              <ul className="mt-2 flex flex-col gap-2">
                {past.map((lesson) => (
                  <li key={lesson.id}>
                    <LessonRow lesson={lesson} group={group} past />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
};

const EmptyLessons = ({ kind }: { kind: LessonKind }) => (
  <div className="relative overflow-hidden rounded-card bg-brand-100 p-6">
    <Squiggle className="-right-6 -top-4 w-52 text-brand-200" />
    <p className="relative font-display text-xl font-bold text-ink">
      {kind === "lesson" ? "Тут з’являться уроки" : "Тут з’являться домашні"}
    </p>
    <p className="relative mt-1 max-w-md text-ink-muted">
      Створіть {kind === "lesson" ? "урок" : "домашнє"} кнопкою вгорі. Майбутні будуть зверху, минулі сховаються нижче.
    </p>
  </div>
);

/** Lessons sort by their day, homework by its deadline. */
const lessonDay = (lesson: Lesson) =>
  (lesson.kind === "homework" ? lesson.dueDate : lesson.date) ?? null;

const isPast = (lesson: Lesson) => {
  const day = lessonDay(lesson);
  return day ? daysUntil(day) < 0 : false;
};

const shortDate = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "short" });

type LessonRowProps = { lesson: Lesson; group: Group; past?: boolean };

/** One line per lesson: day, title, what's inside, quick actions. Opens into the full card. */
const LessonRow = ({ lesson, group, past = false }: LessonRowProps) => {
  const [open, setOpen] = useState(false);
  const { completions } = useTeacherState();
  const style = KIND_STYLES[lesson.kind];
  const Icon = style.icon;
  const day = lessonDay(lesson);
  const submitted = finishedCount(completions, lesson.id);
  const panelId = `lesson-panel-${lesson.id}`;
  const otherKind: LessonKind = lesson.kind === "lesson" ? "homework" : "lesson";

  return (
    <div
      className={cn(
        "rounded-card border-2 transition-colors",
        past ? "border-transparent bg-surface-muted/70" : "border-line bg-surface-card",
        open && "border-brand-300 bg-surface-card",
      )}
    >
      <div className="flex items-center gap-4 p-3 pr-4">
        <span
          className={cn(
            "flex w-16 shrink-0 flex-col items-center rounded-2xl py-1.5 text-center",
            past ? "bg-surface-card text-ink-subtle" : style.tile,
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
            {!past && <LessonOriginBadge lesson={lesson} />}
          </span>
          <span className="block truncate text-sm text-ink-muted">
            {style.label}
            {day &&
              ` · ${lesson.kind === "homework" ? "здати до " : ""}${formatDueDate(day)} (${
                lesson.kind === "homework" ? relativeDue(daysUntil(day)) : relativeLessonDay(daysUntil(day))
              })`}
            {` · ${lesson.gameIds.length} ${plural(lesson.gameIds.length, "гра", "гри", "ігор")}`}
            {` · ${lesson.words.length} ${plural(lesson.words.length, "слово", "слова", "слів")}`}
            {lesson.grammarTopic && ` · ${lesson.grammarTopic}`}
          </span>
        </button>
        {lesson.kind === "homework" && (
          <span className="shrink-0 rounded-full bg-lime-100 px-3 py-1 text-sm font-bold text-lime-700 tabular-nums">
            здали {submitted} з {group.studentCount}
          </span>
        )}
        <span className="flex shrink-0 items-center gap-1">
          {lesson.kind === "lesson" && !past && (
            <RowAction href={`/present/${group.id}/${lesson.id}`} label="Показати на уроці" newTab tone="brand">
              <MonitorPlay className="size-5" strokeWidth={2.25} />
            </RowAction>
          )}
          <RowAction href={`/teacher/groups/${group.id}/lessons/new?from=${lesson.id}&kind=${lesson.kind}`} label="Дублювати">
            <Copy className="size-5" strokeWidth={2.25} />
          </RowAction>
          <RowAction
            href={`/teacher/groups/${group.id}/lessons/new?from=${lesson.id}&kind=${otherKind}`}
            label={otherKind === "homework" ? "Зробити з нього домашнє" : "Зробити з нього урок"}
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
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Згорнути" : "Усе про урок"}
            onClick={() => setOpen((value) => !value)}
            className="flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            <ChevronDown aria-hidden="true" className={cn("size-5 transition-transform", open && "rotate-180")} strokeWidth={2.5} />
          </button>
        </span>
      </div>
      {open && (
        <div id={panelId} className="border-t-2 border-line p-2">
          <LessonCard lesson={lesson} studentCount={group.studentCount} groupId={group.id} />
        </div>
      )}
    </div>
  );
};

type RowActionProps = {
  href: string;
  label: string;
  newTab?: boolean;
  tone?: "brand";
  children: ReactNode;
};

/** Round icon link with a tooltip; the label is also read out by screen readers. */
const RowAction = ({ href, label, newTab = false, tone, children }: RowActionProps) => (
  <Link
    href={href}
    target={newTab ? "_blank" : undefined}
    title={label}
    className={cn(
      "flex size-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:shadow-focus",
      tone === "brand" ? "bg-brand-600 text-white hover:bg-brand-700" : "text-ink-muted hover:bg-surface-muted hover:text-ink",
    )}
  >
    <span aria-hidden="true">{children}</span>
    <span className="sr-only">
      {label}
      {newTab && " (відкриється в новій вкладці)"}
    </span>
  </Link>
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
};

const LessonCard = ({ lesson, studentCount, groupId }: LessonCardProps) => {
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
    <article className="flex flex-col gap-5 rounded-card border-2 border-line bg-surface-card p-6">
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

      <dl className="grid grid-cols-[6rem_1fr] items-start gap-x-4 gap-y-3 border-t-2 border-line pt-5">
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
  return (
    <Link
      href={`/teacher/groups/${group.id}/dictionary`}
      className="group flex items-center gap-3 rounded-card border-2 border-line bg-surface-card p-5 transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
        <BookA aria-hidden="true" className="size-6" strokeWidth={2.25} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl font-bold text-ink">
          Словник
        </span>
        <span className="block text-sm text-ink-muted tabular-nums">
          {words > 0
            ? `${words} ${plural(words, "слово", "слова", "слів")} у ${folders} ${plural(folders, "папці", "папках", "папках")}`
            : "Слова за папками: Unit 1, Професії…"}
        </span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5"
        strokeWidth={2.5}
      />
    </Link>
  );
};

const StudentsCard = ({ group, onInvite }: StudentsCardProps) => {
  const { students, completions, practices } = useTeacherState();
  const groupStudents = students.filter(
    (student) => student.groupId === group.id,
  );
  const freeSlots = Math.max(group.studentCount - groupStudents.length, 0);

  return (
    <Card className="p-6">
      <h2 className="font-display text-xl font-bold text-ink">
        Учні{" "}
        <span className="font-sans text-base font-semibold text-ink-subtle tabular-nums [-webkit-text-stroke:0]">
          ({groupStudents.length} / {group.studentCount})
        </span>
      </h2>
      <p className="mt-1 mb-4 text-sm text-ink-muted">
        Натисніть на учня, щоб побачити прогрес, слова й коли грали. Це бачите
        лише ви.
      </p>
      <ul className="mb-4 flex flex-col gap-2">
        {groupStudents.map((student) => {
          const last = [
            ...completions.filter(
              (completion) => completion.studentId === student.id,
            ),
            ...practices.filter(
              (practice) => practice.studentId === student.id,
            ),
          ]
            .map((item) => item.finishedAt)
            .toSorted()
            .at(-1);
          return (
            <li key={student.id} className="flex items-center gap-1">
              <Link
                href={`/teacher/groups/${group.id}/students/${student.id}`}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-[16px] border-2 border-line px-3 py-2.5 transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <GroupAvatar avatar={student.avatar} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink">
                    {student.name}
                  </span>
                  <span className="block truncate text-xs text-ink-muted">
                    {last
                      ? `Востаннє: ${dateFormatter.format(new Date(last))}`
                      : "Ще не грали"}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-ink-subtle"
                  strokeWidth={2.5}
                />
              </Link>
              <DeleteStudentButton student={student} look="icon" />
            </li>
          );
        })}
        {Array.from({ length: freeSlots }, (_, index) => (
          <li
            key={`free-${index}`}
            className="flex items-center gap-3 rounded-[16px] border-2 border-dashed border-line-strong px-3 py-2.5"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
              <UserRound
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.25}
              />
            </span>
            <p className="text-sm font-bold text-ink-muted">Чекаємо на учня</p>
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={onInvite} className="w-full">
        <UserPlus aria-hidden="true" className="size-5" strokeWidth={2.25} />
        Запросити учнів
      </Button>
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
  <Card className="p-6">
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
  { label: string; icon: typeof Circle; className: string; iconClass: string }
> = {
  done: {
    label: "пройдено",
    icon: CircleCheck,
    className: "bg-lime-100 border-lime-300",
    iconClass: "text-lime-700",
  },
  current: {
    label: "проходимо зараз",
    icon: CircleDot,
    className: "bg-brand-100 border-brand-500",
    iconClass: "text-brand-700",
  },
  next: {
    label: "ще не почали",
    icon: Circle,
    className: "bg-surface-card border-line",
    iconClass: "text-ink-subtle",
  },
};

type CourseProgressProps = {
  group: Group;
  lessons: Lesson[];
  unitContents: Record<string, UnitContent>;
};

/**
 * Units of the group's book as modules: the unit of the newest lesson is "now",
 * units that already had lessons are "done", the rest are "next".
 */
const CourseProgress = ({
  group,
  lessons,
  unitContents,
}: CourseProgressProps) => {
  const { books, feedback } = useTeacherState();
  const [pickedUnitId, setPickedUnitId] = useState<string | null>(null);
  const book = findBook(group.bookId, books);
  if (!book) return null;

  const { heldLessons, sectionDone, sectionPlanned, progressOf, statusOf, doneCount } = courseStatus({
    book,
    lessons,
    unitContents,
    feedback,
  });
  const share = Math.round((doneCount / Math.max(book.units.length, 1)) * 100);
  const selectedId =
    pickedUnitId ??
    book.units.find((unit) => statusOf(unit.id) === "current")?.id ??
    book.units.find((unit) => statusOf(unit.id) === "next")?.id ??
    book.units[0]?.id;
  const selected = book.units.find((unit) => unit.id === selectedId);

  return (
    <section
      aria-labelledby="course-heading"
      className="mb-6 rounded-card border-2 border-line bg-surface-card p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-6">
        <h2
          id="course-heading"
          className="shrink-0 font-display text-xl font-bold text-ink"
        >
          Курс · {book.title}
        </h2>
        <div className="flex max-w-md flex-1 items-center gap-3">
          <span
            role="progressbar"
            aria-label="Пройдено юнітів"
            aria-valuemin={0}
            aria-valuemax={book.units.length}
            aria-valuenow={doneCount}
            className="h-3 flex-1 overflow-hidden rounded-full bg-surface-muted"
          >
            <span
              className="block h-full rounded-full bg-lime-300"
              style={{ width: `${share}%` }}
            />
          </span>
          <span className="shrink-0 text-sm font-bold text-ink tabular-nums">
            Пройдено {doneCount} з {book.units.length}
          </span>
        </div>
      </div>
      <ol className="grid grid-cols-3 gap-3 xl:grid-cols-5">
        {book.units.map((unit) => {
          const status = statusOf(unit.id);
          const style = UNIT_STATUS_STYLES[status];
          const Icon = style.icon;
          const topic = unitContents[unit.id]?.topic;
          const { done, total } = progressOf(unit.id);
          const isSelected = unit.id === selectedId;
          return (
            <li key={unit.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                aria-current={status === "current" ? "step" : undefined}
                onClick={() => setPickedUnitId(unit.id)}
                className={cn(
                  "flex h-full min-h-24 w-full flex-col gap-1.5 rounded-[16px] border-2 p-3.5 text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus",
                  style.className,
                  isSelected && "ring-2 ring-brand-600 ring-offset-2",
                )}
              >
                <span className="flex items-center justify-between gap-1">
                  <span className="font-display text-base font-bold text-ink">
                    {unit.title}
                  </span>
                  <Icon
                    aria-hidden="true"
                    className={cn("size-4 shrink-0", style.iconClass)}
                    strokeWidth={2.5}
                  />
                </span>
                <span className="line-clamp-2 text-sm text-ink-muted">
                  {topic || "Тему ще не додано"}
                </span>
                {total > 0 ? (
                  <span className="mt-auto flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-card"
                    >
                      <span
                        className="block h-full rounded-full bg-lime-700"
                        style={{
                          width: `${Math.round((done / total) * 100)}%`,
                        }}
                      />
                    </span>
                    <span className="text-xs font-bold text-ink tabular-nums">
                      {done} з {total}
                    </span>
                    <span className="sr-only">тем пройдено, {style.label}</span>
                  </span>
                ) : (
                  <span className="mt-auto text-xs font-semibold text-ink-subtle">
                    {style.label}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {selected && (
        <UnitTopics
          groupId={group.id}
          bookId={book.id}
          unitId={selected.id}
          unitTitle={selected.title}
          content={unitContents[selected.id]}
          isDone={(code) => sectionDone(selected.id, code)}
          isPlanned={(code) => sectionPlanned(selected.id, code)}
        />
      )}
      <BookOverview
        units={book.units}
        unitContents={unitContents}
        heldLessons={heldLessons}
      />
    </section>
  );
};

type BookOverviewProps = {
  units: { id: string; title: string }[];
  unitContents: Record<string, UnitContent>;
  heldLessons: Lesson[];
};

const lessonGrammarTitles = (lesson: Lesson) =>
  (lesson.grammarTopic ?? "")
    .split(" · ")
    .map((title) => title.trim())
    .filter(Boolean);

/**
  Which grammar the class has had, across units. Units and their topics are shown above.
  Grammar counts as covered after any held lesson on it, from the book or the teacher's own topic.
*/
const BookOverview = ({
  units,
  unitContents,
  heldLessons,
}: BookOverviewProps) => {
  const bookGrammar = [
    ...new Set(
      units.flatMap((unit) => {
        const content = unitContents[unit.id];
        return [
          ...(content?.sections ?? []).map((section) => section.grammar ?? ""),
          ...unitGrammars(content).map((block) => block.title),
        ].filter(Boolean);
      }),
    ),
  ];
  const heldGrammar = new Set(heldLessons.flatMap(lessonGrammarTitles));
  const offBookGrammar = [...heldGrammar].filter(
    (title) => !bookGrammar.includes(title),
  );
  const grammarDone = bookGrammar.filter((title) => heldGrammar.has(title));

  return (
    <details className="group mt-4 rounded-[20px] bg-surface-muted">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-[20px] px-4 py-3 font-bold text-ink focus-visible:outline-none focus-visible:shadow-focus [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-4 text-brand-600 transition-transform group-open:rotate-90"
          strokeWidth={2.5}
        />
        Граматика: пройдено {grammarDone.length} з {bookGrammar.length}
        {offBookGrammar.length > 0 &&
          ` · ще ${offBookGrammar.length} з уроків на свою тему`}
      </summary>
      <div className="px-4 pb-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <GrammarList
            title="Граматика книги"
            titles={bookGrammar}
            held={heldGrammar}
            empty="Граматику ще не додано в юніти."
          />
          {offBookGrammar.length > 0 && (
            <GrammarList
              title="З ваших уроків на свою тему"
              titles={offBookGrammar}
              held={heldGrammar}
            />
          )}
        </div>
      </div>
    </details>
  );
};

type GrammarListProps = {
  title: string;
  titles: string[];
  held: Set<string>;
  empty?: string;
};

const GrammarList = ({ title, titles, held, empty }: GrammarListProps) => (
  <div>
    <p className="mb-1.5 text-xs font-bold tracking-wide text-ink-muted uppercase">
      {title}
    </p>
    {titles.length > 0 ? (
      <ul className="flex flex-wrap gap-1.5">
        {titles.map((item) => {
          const done = held.has(item);
          return (
            <li
              key={item}
              lang="en"
              className={cn(
                "rounded-full px-3 py-1 text-sm font-bold",
                done
                  ? "bg-lime-200 text-lime-700"
                  : "bg-surface-card text-ink-muted",
              )}
            >
              {done && <span aria-hidden="true">✓ </span>}
              {item}
              {done && (
                <span className="sr-only" lang="uk">
                  , пройдено
                </span>
              )}
            </li>
          );
        })}
      </ul>
    ) : (
      <p className="text-sm text-ink-subtle">{empty}</p>
    )}
  </div>
);

type UnitTopicsProps = {
  groupId: string;
  bookId: string;
  unitId: string;
  unitTitle: string;
  content?: UnitContent;
  isDone: (code: string) => boolean;
  isPlanned: (code: string) => boolean;
};

const WORDS_SHOWN = 6;

const TOPIC_STATUS = {
  done: {
    label: "Пройдено",
    row: "border-lime-300 bg-lime-100",
    badge: "bg-lime-300 text-ink",
  },
  working: {
    label: "В роботі",
    row: "border-brand-500 bg-brand-50",
    badge: "bg-brand-600 text-white",
  },
  new: {
    label: "Ще не проходили",
    row: "border-line bg-surface-card",
    badge: "bg-surface-muted text-ink-muted",
  },
} as const;

/** The chosen unit's lessons 1.1, 1.2…: what's covered, what's next, and a lesson from any of them. */
const UnitTopics = ({
  groupId,
  bookId,
  unitId,
  unitTitle,
  content,
  isDone,
  isPlanned,
}: UnitTopicsProps) => {
  const sections = content?.sections ?? [];
  return (
    <div className="mt-4 rounded-[18px] bg-surface-muted p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-display text-base font-bold text-ink">
          Теми {unitTitle}
          {content?.topic && (
            <span className="font-sans font-semibold text-ink-muted">
              {" "}
              · {content.topic}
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
      {sections.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Тем ще немає.{" "}
          <Link
            href={`/teacher/books/${bookId}`}
            className="font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            Заповніть юніт з PDF
          </Link>
          , і тут з’являться теми 1.1, 1.2…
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
                className={cn(
                  "flex items-center gap-3 rounded-[16px] border-2 py-2.5 pr-2 pl-4",
                  status.row,
                )}
              >
                <span className="w-9 shrink-0 font-display font-bold text-ink tabular-nums">
                  {section.code}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span lang="en" className="font-bold text-ink">
                      {section.title || "Без назви"}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-bold",
                        status.badge,
                      )}
                    >
                      {status.label}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-ink-muted">
                    {section.words.length > 0 ? (
                      <>
                        Слова:{" "}
                        <span lang="en" className="text-ink">
                          {section.words.slice(0, WORDS_SHOWN).join(", ")}
                        </span>
                        {extraWords > 0 && ` і ще ${extraWords}`}
                      </>
                    ) : (
                      "Слів у темі ще немає"
                    )}
                  </span>
                  {section.grammar && (
                    <span className="block text-sm text-ink-muted">
                      Граматика:{" "}
                      <span lang="en" className="text-ink">
                        {section.grammar}
                      </span>
                    </span>
                  )}
                </span>
                <Link
                  href={createHref("lesson")}
                  className="shrink-0 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white transition-[transform,background-color] hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
                >
                  + Урок
                  <span className="sr-only"> з теми {section.code}</span>
                </Link>
                <Link
                  href={createHref("homework")}
                  className="shrink-0 rounded-full border-2 border-lime-700/40 bg-lime-200 px-4 py-1.5 text-sm font-bold text-ink transition-[transform,background-color] hover:bg-lime-300 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
                >
                  + Домашнє
                  <span className="sr-only"> з теми {section.code}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {sections.length > 0 && (
        <p className="mt-2 text-xs text-ink-muted">
          Слова й граматика теми підтягнуться у форму самі.
        </p>
      )}
    </div>
  );
};
