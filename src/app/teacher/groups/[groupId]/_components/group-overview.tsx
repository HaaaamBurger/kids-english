"use client";

import { BookA, CalendarClock, Flame, Inbox, UsersRound, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { GroupAvatar } from "@/components/group-avatar";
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

type BookProgress = { title: string; done: number; total: number; currentUnit?: string } | null;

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

      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onOpenTab("lessons")}
          className="flex items-center gap-4 rounded-card border-2 border-line bg-surface-card p-5 text-left transition-colors hover:border-brand-300 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
            <CalendarClock aria-hidden="true" className="size-6" strokeWidth={2.25} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-ink-muted">Наступне заняття</span>
            <span className="block font-display text-xl font-bold text-ink">
              {nextDate ? formatShortDay(nextDate) : "Розклад не задано"}
              {group.scheduleTime && nextDate ? ` · ${group.scheduleTime}` : ""}
            </span>
            <span className="block truncate text-sm text-ink-muted">
              {nextLesson ? nextLesson.topic : "Урок ще не створено"}
            </span>
          </span>
        </button>
        <Link
          href="/teacher/inbox"
          className="flex items-center gap-4 rounded-card border-2 border-line bg-lime-100 p-5 transition-colors hover:border-lime-300 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <span className="flex size-12 items-center justify-center rounded-2xl bg-lime-300 text-ink">
            <Inbox aria-hidden="true" className="size-6" strokeWidth={2.25} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-lime-700">Домашні зараз</span>
            <span className="block font-display text-xl font-bold text-ink">
              {openHomework.length > 0
                ? `${openHomework.length} ${plural(openHomework.length, "відкрите", "відкриті", "відкритих")}`
                : "Немає відкритих"}
            </span>
            <span className="block text-sm text-ink-muted">Відповіді дітей у «Вхідних» →</span>
          </span>
        </Link>
      </div>

      <section className="rounded-card border-2 border-line bg-surface-card p-5" aria-labelledby="overview-students">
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
                      className="h-3 overflow-hidden rounded-full bg-surface-muted"
                    >
                      <span className="block h-full rounded-full bg-brand-600" style={{ width: `${share}%` }} />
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
  <div className="flex items-center gap-4 rounded-card border-2 border-line bg-surface-card p-5">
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

const ActivityChart = ({ weeks }: { weeks: Week[] }) => {
  const max = Math.max(4, ...weeks.flatMap((week) => [week.given, week.played]));
  return (
    <section className="rounded-card border-2 border-line bg-surface-card p-5" aria-labelledby="activity-heading">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 id="activity-heading" className="font-display text-xl font-bold text-ink">
            Активність групи
          </h3>
          <p className="text-sm text-ink-muted">Останні {WEEKS_SHOWN} тижнів</p>
        </div>
        <div className="flex gap-4 text-xs font-bold text-ink-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-lime-300" /> задано
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-ink" /> зіграно
          </span>
        </div>
      </div>
      <ol className="mt-5 grid h-44 grid-cols-6 items-end gap-3 border-b-2 border-line">
        {weeks.map((week) => (
          <li key={week.label} className="group/bar relative flex h-full items-end justify-center gap-1.5">
            <span
              className="w-1/3 max-w-5 rounded-t-full bg-lime-300 transition-[height]"
              style={{ height: `${(week.given / max) * 100}%`, minHeight: week.given ? 6 : 2 }}
            />
            <span
              className="w-1/3 max-w-5 rounded-t-full bg-ink transition-[height]"
              style={{ height: `${(week.played / max) * 100}%`, minHeight: week.played ? 6 : 2 }}
            />
            <span className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 rounded-lg bg-ink px-2 py-1 text-xs font-bold whitespace-nowrap text-white opacity-0 transition-opacity group-hover/bar:opacity-100">
              задано {week.given} · зіграно {week.played}
            </span>
            <span className="sr-only">
              Тиждень з {week.label}: задано {week.given}, зіграно {week.played}
            </span>
          </li>
        ))}
      </ol>
      <ol aria-hidden="true" className="mt-2 grid grid-cols-6 gap-3 text-center text-xs font-semibold text-ink-subtle">
        {weeks.map((week) => (
          <li key={week.label}>{week.label}</li>
        ))}
      </ol>
    </section>
  );
};

const GAUGE_LENGTH = 251;

const BookGauge = ({ book, onOpen }: { book: BookProgress; onOpen: () => void }) => {
  const share = book && book.total > 0 ? book.done / book.total : 0;
  return (
    <section
      className="flex flex-col rounded-card border-2 border-line bg-surface-card p-5"
      aria-labelledby="book-gauge-heading"
    >
      <h3 id="book-gauge-heading" className="font-display text-xl font-bold text-ink">
        Книга
      </h3>
      <p className="truncate text-sm text-ink-muted">{book?.title ?? "Книгу не вибрано"}</p>
      <svg viewBox="0 0 200 118" className="mx-auto mt-3 w-full max-w-56" role="img" aria-label={`Пройдено ${Math.round(share * 100)}% книги`}>
        <path d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke="var(--color-surface-muted)" strokeWidth="20" strokeLinecap="round" />
        <path
          d="M20 105 A80 80 0 0 1 180 105"
          fill="none"
          stroke="var(--color-brand-600)"
          strokeWidth="20"
          strokeLinecap="round"
          strokeDasharray={GAUGE_LENGTH}
          strokeDashoffset={GAUGE_LENGTH * (1 - share)}
          className="transition-[stroke-dashoffset] duration-700"
        />
        <text x="100" y="86" textAnchor="middle" className="fill-ink font-display text-[30px] font-bold">
          {Math.round(share * 100)}%
        </text>
        <text x="100" y="106" textAnchor="middle" className="fill-ink-muted text-[12px] font-semibold">
          {book ? `${book.done} з ${book.total} юнітів` : "—"}
        </text>
      </svg>
      {book?.currentUnit && (
        <p className="mt-1 text-center text-sm font-bold text-brand-700">Зараз: {book.currentUnit}</p>
      )}
      <button
        type="button"
        onClick={onOpen}
        className="mt-auto self-center pt-3 text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
      >
        Юніти й теми →
      </button>
    </section>
  );
};
