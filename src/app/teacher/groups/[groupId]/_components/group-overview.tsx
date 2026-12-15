"use client";

import { Backpack, BookA, CalendarClock, Flame, Inbox, MonitorPlay, Plus, UsersRound, Zap } from "lucide-react";
import { daysUntil, relativeDue } from "@/lib/due-date";
import Link from "next/link";
import { useState } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { Sparkles } from "@/components/hero-doodles";
import type { UnitStatus } from "./course-status";
import { cn } from "@/lib/cn";
import { dictionaryWordCount, groupDictionary } from "@/lib/group-dictionary";
import { plural } from "@/lib/plural";
import { formatShortDay, nextLessonDates, todayIso } from "@/lib/schedule";
import {
  finishedCount,
  useTeacherState,
  type Group,
  type Lesson,
} from "@/lib/teacher-store";

const DAY_MS = 24 * 60 * 60 * 1000;
/** White card lifted off the glass panel by a soft lilac shadow. */
const SURFACE = "rounded-card border-2 border-brand-100 bg-white shadow-[0_14px_30px_-20px_rgb(91_33_182/0.5)]";
const WEEKS_SHOWN = 6;

const dayKey = (iso: string) => iso.slice(0, 10);

/** Monday of the week the date falls in, as "YYYY-MM-DD". */
const weekStart = (date: Date) => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
};

const weekLabel = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "numeric" });

/** Days in a row, up to today or yesterday, on which the child played anything. */
const streakOf = (days: Set<string>) => {
  const cursor = new Date();
  const key = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  if (!days.has(key(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(key(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

type UnitStop = { title: string; status: UnitStatus };
type BookProgress = { title: string; done: number; total: number; units: UnitStop[]; currentUnit?: string } | null;

type GroupOverviewProps = {
  group: Group;
  lessons: Lesson[];
  book: BookProgress;
  onOpenTab: (tab: "lessons" | "students" | "book") => void;
};

/** The group at a glance: key numbers, activity by week, the book gauge and every child's progress. */
export const GroupOverview = ({ group, lessons, book, onOpenTab }: GroupOverviewProps) => {
  const state = useTeacherState();
  const { students, completions, practices } = state;
  const groupStudents = students.filter((student) => student.groupId === group.id);
  const activity = [
    ...completions.filter((item) => item.groupId === group.id),
    ...practices.filter((item) => item.groupId === group.id),
  ];
  const [now] = useState(() => Date.now());
  const weekAgo = now - 7 * DAY_MS;
  const activeThisWeek = new Set(
    activity.filter((item) => new Date(item.finishedAt).getTime() >= weekAgo).map((item) => item.studentId),
  ).size;
  const playsThisWeek = activity.filter((item) => new Date(item.finishedAt).getTime() >= weekAgo).length;

  const homework = lessons.filter((lesson) => lesson.kind === "homework");
  const expected = homework.length * groupStudents.length;
  const submitted = homework.reduce((sum, item) => sum + finishedCount(completions, item.id), 0);
  const homeworkShare = expected > 0 ? Math.round((submitted / expected) * 100) : null;

  const words = dictionaryWordCount(groupDictionary(state, group).dictionary);

  // Weekly bars: what was given (lessons and homework by their day) and what children played.
  const thisWeek = weekStart(new Date());
  const weeks = Array.from({ length: WEEKS_SHOWN }, (_, index) => {
    const start = new Date(thisWeek);
    start.setDate(start.getDate() - (WEEKS_SHOWN - 1 - index) * 7);
    const end = start.getTime() + 7 * DAY_MS;
    const inWeek = (iso?: string | null) => {
      if (!iso) return false;
      const time = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).getTime();
      return time >= start.getTime() && time < end;
    };
    return {
      label: weekLabel.format(start),
      given: lessons.filter((lesson) =>
        inWeek(lesson.kind === "homework" ? lesson.dueDate : (lesson.date ?? lesson.createdAt)),
      ).length,
      played: activity.filter((item) => inWeek(item.finishedAt)).length,
    };
  });

  const today = todayIso();
  const nextLesson = lessons
    .filter((lesson) => lesson.kind === "lesson" && lesson.date && lesson.date >= today)
    .toSorted((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))[0];
  const nextDate = nextLesson?.date ?? nextLessonDates(group.scheduleDays ?? [], 1)[0];
  const openHomework = homework.filter((item) => item.dueDate && item.dueDate >= today);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <NextLessonCard group={group} date={nextDate} lesson={nextLesson} />
        <HomeworkNowCard group={group} open={openHomework} studentCount={groupStudents.length} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Stat
          icon={UsersRound}
          tone="bg-brand-100 text-brand-700"
          label="Грали цього тижня"
          value={`${activeThisWeek}`}
          suffix={`/ ${groupStudents.length}`}
          note={playsThisWeek > 0 ? `${playsThisWeek} ${plural(playsThisWeek, "гра", "гри", "ігор")}` : undefined}
        />
        <Stat
          icon={Zap}
          tone="bg-lime-200 text-lime-700"
          label="Домашні здано"
          value={homeworkShare === null ? "—" : `${homeworkShare}%`}
          note={homework.length > 0 ? `${submitted} з ${expected}` : "домашніх ще не було"}
        />
        <Stat
          icon={BookA}
          tone="bg-pink-100 text-pink-700"
          label="Слів у словнику"
          value={`${words}`}
          note={book ? book.title : undefined}
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-4">
        <ActivityChart weeks={weeks} />
        <BookGauge book={book} onOpen={() => onOpenTab("book")} />
      </div>

      <section className={cn(SURFACE, "p-5")} aria-labelledby="overview-students">
        <div className="mb-4 flex items-center justify-between">
          <h3 id="overview-students" className="font-display text-xl font-bold text-ink">
            Учні
          </h3>
          <button
            type="button"
            onClick={() => onOpenTab("students")}
            className="text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            Усі учні →
          </button>
        </div>
        {groupStudents.length === 0 ? (
          <p className="text-ink-muted">Учні ще не приєдналися. Запросіть їх у вкладці «Учні».</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {groupStudents.map((student) => {
              const own = activity.filter((item) => item.studentId === student.id);
              const done = homework.filter((item) =>
                completions.some((c) => c.lessonId === item.id && c.studentId === student.id),
              ).length;
              const share = homework.length > 0 ? Math.round((done / homework.length) * 100) : 0;
              const streak = streakOf(new Set(own.map((item) => dayKey(item.finishedAt))));
              const last = own.map((item) => item.finishedAt).toSorted().at(-1);
              const idleDays = last ? Math.floor((now - new Date(last).getTime()) / DAY_MS) : null;
              const lagging = idleDays === null || idleDays >= 4;
              return (
                <li key={student.id}>
                  <Link
                    href={`/teacher/groups/${group.id}/students/${student.id}`}
                    className="grid grid-cols-[minmax(0,12rem)_minmax(0,1fr)_3rem_minmax(0,10rem)] items-center gap-4 rounded-2xl px-2 py-1.5 hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <GroupAvatar avatar={student.avatar} size="sm" />
                      <span className="truncate font-bold text-ink">{student.name}</span>
                    </span>
                    <span
                      role="progressbar"
                      aria-label={`Домашні ${student.name}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={share}
                      className="h-3 overflow-hidden rounded-full bg-brand-50"
                    >
                      <span className="block h-full rounded-full bg-lime-700" style={{ width: `${share}%` }} />
                    </span>
                    <span className="text-right text-sm font-bold text-ink tabular-nums">{share}%</span>
                    <span
                      className={cn(
                        "flex items-center gap-1.5 text-sm font-semibold",
                        streak > 0 ? "text-ink" : lagging ? "text-ink-danger" : "text-ink-muted",
                      )}
                    >
                      <Flame
                        aria-hidden="true"
                        className={cn("size-4", streak > 0 ? "text-orange-500" : "text-ink-subtle")}
                        strokeWidth={2.5}
                      />
                      {streak > 0
                        ? `${streak} ${plural(streak, "день", "дні", "днів")} поспіль`
                        : idleDays === null
                          ? "ще не грали"
                          : `не грали ${idleDays} ${plural(idleDays, "день", "дні", "днів")}`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

type StatProps = {
  icon: typeof UsersRound;
  tone: string;
  label: string;
  value: string;
  suffix?: string;
  note?: string;
};

const Stat = ({ icon: Icon, tone, label, value, suffix, note }: StatProps) => (
  <div className={cn(SURFACE, "flex items-center gap-4 p-5")}>
    <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", tone)}>
      <Icon aria-hidden="true" className="size-6" strokeWidth={2.25} />
    </span>
    <span className="min-w-0">
      <span className="block text-sm font-bold text-ink-muted">{label}</span>
      <span className="flex items-baseline gap-1.5">
        <span className="font-display text-3xl font-bold text-ink tabular-nums">{value}</span>
        {suffix && <span className="font-bold text-ink-muted tabular-nums">{suffix}</span>}
      </span>
      {note && <span className="block truncate text-xs font-semibold text-ink-subtle">{note}</span>}
    </span>
  </div>
);

type Week = { label: string; given: number; played: number };

/**
 * Six weeks side by side: lime is what the teacher gave (lessons and homework), purple is how many games
 * the children played. Numbers sit on the bars, this week is highlighted.
 */
const ActivityChart = ({ weeks }: { weeks: Week[] }) => {
  const max = Math.max(4, ...weeks.flatMap((week) => [week.given, week.played]));
  const quiet = weeks.every((week) => week.given === 0 && week.played === 0);
  const current = weeks.at(-1);
  return (
    <section className={cn(SURFACE, "p-5")} aria-labelledby="activity-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="activity-heading" className="font-display text-xl font-bold text-ink">
            Активність групи
          </h3>
          <p className="text-sm text-ink-muted">Що ви дали і скільки діти зіграли, по тижнях</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="flex items-center gap-1.5 rounded-full bg-lime-100 px-2.5 py-1 text-lime-700">
            <span className="size-2.5 rounded-full bg-lime-500" /> уроки й домашні
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-brand-700">
            <span className="size-2.5 rounded-full bg-brand-600" /> ігри дітей
          </span>
        </div>
      </div>
      <div className="relative mt-4">
        <ol className="grid h-44 grid-cols-6 items-end gap-2 border-b-2 border-brand-100">
          {weeks.map((week, index) => {
            const isNow = index === weeks.length - 1;
            return (
              <li
                key={week.label}
                className={cn(
                  "relative flex h-full items-end justify-center gap-1.5 rounded-t-2xl px-1 pt-6",
                  isNow && "bg-brand-50",
                )}
              >
                {[
                  { value: week.given, bar: "bg-lime-500", text: "text-lime-700" },
                  { value: week.played, bar: "bg-brand-600", text: "text-brand-700" },
                ].map((column, columnIndex) => (
                  <span key={columnIndex} className="flex h-full w-1/3 max-w-6 flex-col items-center justify-end">
                    {column.value > 0 && (
                      <span aria-hidden="true" className={cn("mb-1 text-xs font-extrabold tabular-nums", column.text)}>
                        {column.value}
                      </span>
                    )}
                    <span
                      className={cn("w-full rounded-t-lg transition-[height]", column.value > 0 ? column.bar : "bg-brand-100")}
                      style={{ height: column.value > 0 ? `${(column.value / max) * 78}%` : 3 }}
                    />
                  </span>
                ))}
                <span className="sr-only">
                  Тиждень з {week.label}: уроків і домашніх {week.given}, ігор {week.played}
                </span>
              </li>
            );
          })}
        </ol>
        {quiet && (
          <p className="absolute inset-x-0 top-10 mx-auto w-fit rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink-muted shadow-[0_6px_18px_-10px_rgb(91_33_182/0.5)]">
            Поки тихо: щойно діти пограють, тут виростуть стовпчики
          </p>
        )}
      </div>
      <ol aria-hidden="true" className="mt-2 grid grid-cols-6 gap-2 text-center text-xs font-semibold text-ink-subtle">
        {weeks.map((week, index) => (
          <li key={week.label} className={cn(index === weeks.length - 1 && "font-extrabold text-brand-700")}>
            {index === weeks.length - 1 ? "цей тиждень" : week.label}
          </li>
        ))}
      </ol>
      {current && (
        <p className="mt-3 text-sm text-ink-muted">
          Цього тижня:{" "}
          <span className="font-bold text-ink">
            {current.given} {plural(current.given, "завдання", "завдання", "завдань")}
          </span>{" "}
          від вас і{" "}
          <span className="font-bold text-ink">
            {current.played} {plural(current.played, "гра", "гри", "ігор")}
          </span>{" "}
          дітей.
        </p>
      )}
    </section>
  );
};

/** Heights of the book spines on the shelf, so the row looks like real books and not a bar chart. */
const SPINE_HEIGHTS = [86, 100, 78, 94, 82, 100, 90, 76, 96, 84, 98, 80];

const unitNumber = (title: string) => title.match(/\d+/)?.[0] ?? "★";

/** The book as a shelf: one spine per unit. Lime spines are done, the white one with a bookmark is now. */
const BookGauge = ({ book, onOpen }: { book: BookProgress; onOpen: () => void }) => {
  const share = book && book.total > 0 ? book.done / book.total : 0;
  const units = book?.units ?? [];
  return (
    <section
      className="relative flex flex-col overflow-hidden rounded-card bg-gradient-to-br from-brand-500 to-brand-700 p-5 text-white shadow-[0_14px_30px_-18px_rgb(91_33_182/0.7)]"
      aria-labelledby="book-gauge-heading"
    >
      <Sparkles className="top-5 right-24 size-6 text-pink-100" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id="book-gauge-heading" className="font-display text-xl font-bold">
            Книга
          </h3>
          <p className="truncate text-sm text-brand-100">{book?.title ?? "Книгу не вибрано"}</p>
        </div>
        <p className="shrink-0 text-right">
          <span className="block font-display text-3xl font-bold tabular-nums">{Math.round(share * 100)}%</span>
          <span className="block text-xs font-semibold text-brand-100 tabular-nums">
            {book ? `${book.done} з ${book.total} юнітів` : "—"}
          </span>
        </p>
      </div>
      {units.length > 0 && (
        <div className="relative mt-4">
          <ol
            aria-label={`Пройдено ${book?.done ?? 0} з ${units.length} юнітів`}
            className="flex h-28 items-end gap-1.5 px-1"
          >
            {units.map((unit, index) => (
              <li
                key={unit.title}
                title={unit.title}
                style={{ height: `${SPINE_HEIGHTS[index % SPINE_HEIGHTS.length]}%` }}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center justify-between rounded-t-lg rounded-b-sm pt-2 pb-1.5 text-xs font-extrabold",
                  unit.status === "done" && "bg-lime-300 text-ink",
                  unit.status === "current" && "bg-white text-brand-700 shadow-[0_0_0_3px_var(--color-lime-300)]",
                  unit.status === "next" && "bg-white/20 text-white/80",
                )}
              >
                {unit.status === "current" && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 right-1 h-6 w-2.5 bg-pink-700 [clip-path:polygon(0_0,100%_0,100%_100%,50%_75%,0_100%)]"
                  />
                )}
                <span aria-hidden="true">{unit.status === "done" ? "✓" : ""}</span>
                <span aria-hidden="true">{unitNumber(unit.title)}</span>
                <span className="sr-only">
                  {unit.title}:{" "}
                  {unit.status === "done" ? "пройдено" : unit.status === "current" ? "проходимо зараз" : "попереду"}
                </span>
              </li>
            ))}
          </ol>
          <span aria-hidden="true" className="block h-2.5 rounded-full bg-white/45 shadow-[0_4px_0_rgb(0_0_0/0.12)]" />
        </div>
      )}
      <p className="relative mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-brand-100">
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="size-2.5 rounded-sm bg-lime-300" />
          пройдено
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="size-2.5 rounded-sm bg-white" />
          зараз
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="size-2.5 rounded-sm bg-white/25" />
          попереду
        </span>
      </p>
      <div className="relative mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        {book?.currentUnit ? (
          <p className="rounded-full bg-lime-300 px-3 py-1 text-sm font-bold text-ink">
            <span className="sr-only">Зараз: </span>
            {book.currentUnit}
          </p>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onOpen}
          className="text-sm font-bold text-white hover:underline focus-visible:outline-none focus-visible:shadow-focus"
        >
          Юніти й теми →
        </button>
      </div>
    </section>
  );
};

const tileMonth = new Intl.DateTimeFormat("uk-UA", { month: "short" });
const tileWeekday = new Intl.DateTimeFormat("uk-UA", { weekday: "short" });

/** A tear-off calendar page: weekday on a brand strip, the big day number, the month. */
const DateTile = ({ date }: { date?: string }) => {
  const day = date ? new Date(`${date}T00:00:00`) : null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex w-[4.5rem] shrink-0 flex-col overflow-hidden rounded-2xl text-center",
        day ? "bg-surface-card shadow-[0_4px_0_var(--color-brand-200)] ring-2 ring-brand-200" : "border-2 border-dashed border-brand-300",
      )}
    >
      <span className={cn("py-0.5 text-xs font-extrabold uppercase", day ? "bg-brand-600 text-white" : "text-brand-600")}>
        {day ? tileWeekday.format(day) : "день"}
      </span>
      <span className="font-display text-3xl leading-tight font-bold text-ink">{day ? day.getDate() : "?"}</span>
      <span className="pb-1 text-xs font-bold text-ink-muted">{day ? tileMonth.format(day).replace(".", "") : "час"}</span>
    </span>
  );
};

const CARD =
  "relative flex items-center gap-4 overflow-hidden rounded-card border-2 p-5 shadow-[0_14px_30px_-20px_rgb(91_33_182/0.5)]";
const CARD_ACTION =
  "relative shrink-0 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-[transform,background-color] focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]";

type NextLessonCardProps = { group: Group; date?: string; lesson?: Lesson };

/** When the class meets next, whether the lesson is ready, and the one thing to do about it. */
const NextLessonCard = ({ group, date, lesson }: NextLessonCardProps) => {
  const days = date ? daysUntil(date) : null;
  const when =
    days === 0 ? "Сьогодні" : days === 1 ? "Завтра" : date ? formatShortDay(date) : null;
  return (
    <div className={cn(CARD, "border-brand-200 bg-brand-50")}>
      <DateTile date={date} />
      <div className="relative min-w-0 flex-1">
        <p className="text-sm font-bold text-brand-700">Наступне заняття</p>
        {when ? (
          <>
            <p className="font-display text-xl font-bold text-ink first-letter:uppercase">
              {when}
              {group.scheduleTime && ` · ${group.scheduleTime}`}
            </p>
            <p className="truncate text-sm text-ink-muted">
              {lesson ? lesson.topic : "Урок ще не підготовлений"}
            </p>
          </>
        ) : (
          <>
            <p className="font-display text-xl font-bold text-ink">Коли зустрічаємося?</p>
            <p className="text-sm text-ink-muted">Задайте дні й час, і тут з’явиться найближчий урок.</p>
          </>
        )}
      </div>
      {!when ? (
        <Link href={`/teacher/groups/${group.id}/edit`} className={cn(CARD_ACTION, "bg-brand-600 text-white hover:bg-brand-700")}>
          <CalendarClock aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Задати розклад
        </Link>
      ) : lesson ? (
        <Link
          href={`/present/${group.id}/${lesson.id}`}
          target="_blank"
          className={cn(CARD_ACTION, "bg-brand-600 text-white hover:bg-brand-700")}
        >
          <MonitorPlay aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Показати
          <span className="sr-only"> (відкриється в новій вкладці)</span>
        </Link>
      ) : (
        <Link
          href={`/teacher/groups/${group.id}/lessons/new?kind=lesson`}
          className={cn(CARD_ACTION, "bg-brand-600 text-white hover:bg-brand-700")}
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Підготувати
        </Link>
      )}
    </div>
  );
};

type HomeworkNowCardProps = { group: Group; open: Lesson[]; studentCount: number };

/** The homework that's due soonest and how many handed it in; with none open, an invitation to give one. */
const HomeworkNowCard = ({ group, open, studentCount }: HomeworkNowCardProps) => {
  const { completions } = useTeacherState();
  const [soonest] = open.toSorted((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  const submitted = soonest ? finishedCount(completions, soonest.id) : 0;
  const share = studentCount > 0 ? Math.round((submitted / studentCount) * 100) : 0;
  const more = open.length - 1;

  return (
    <div className={cn(CARD, "border-lime-300 bg-lime-100")}>
      <span aria-hidden="true" className="flex size-[4.5rem] shrink-0 items-center justify-center rounded-2xl bg-lime-300 text-ink">
        <Backpack className="size-8" strokeWidth={2.25} />
      </span>
      <div className="relative min-w-0 flex-1">
        <p className="text-sm font-bold text-lime-700">
          Домашнє{soonest?.dueDate && ` · здати ${relativeDue(daysUntil(soonest.dueDate))}`}
        </p>
        {soonest ? (
          <>
            <p className="truncate font-display text-xl font-bold text-ink">{soonest.topic}</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span
                role="progressbar"
                aria-label="Здали домашнє"
                aria-valuemin={0}
                aria-valuemax={studentCount}
                aria-valuenow={submitted}
                className="h-2.5 max-w-40 flex-1 overflow-hidden rounded-full bg-white"
              >
                <span className="block h-full rounded-full bg-brand-600" style={{ width: `${share}%` }} />
              </span>
              <span className="text-sm font-bold text-ink tabular-nums">
                здали {submitted} з {studentCount}
              </span>
              {more > 0 && <span className="text-sm text-ink-muted">· ще {more}</span>}
            </div>
          </>
        ) : (
          <>
            <p className="font-display text-xl font-bold text-ink">Час для нових ігор</p>
            <p className="text-sm text-ink-muted">Відкритих домашніх немає. Задайте до наступного уроку.</p>
          </>
        )}
      </div>
      {soonest ? (
        <Link href="/teacher/inbox" className={cn(CARD_ACTION, "bg-lime-500 text-ink hover:bg-lime-400")}>
          <Inbox aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Відповіді
        </Link>
      ) : (
        <Link
          href={`/teacher/groups/${group.id}/lessons/new?kind=homework`}
          className={cn(CARD_ACTION, "bg-lime-500 text-ink hover:bg-lime-400")}
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Задати домашнє
        </Link>
      )}
    </div>
  );
};
