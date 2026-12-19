"use client";

import { ArrowRight, NotebookPen } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { unitTitleFor } from "@/lib/book-import";
import { cn } from "@/lib/cn";
import { daysUntil } from "@/lib/due-date";
import { plural } from "@/lib/plural";
import { localDay } from "@/lib/student-stats";
import type { Lesson } from "@/lib/teacher-store";
import {
  addDays,
  nextLesson,
  lastLessonNote,
  homeworkStatus,
  unsubmittedHomework,
  parentHref,
  pastLessons,
  weekStart,
  type ChildData,
  type ParentNote,
} from "./parent-data";
import {
  fillDemoFeedback,
  fillDemoHistory,
  fillDemoThisWeek,
  isDemoGroup,
} from "./demo-child";
import { ParentGreeting } from "./greeting";
import { weekSummary } from "./week-summary";
import { Statistics, TeacherFeedback } from "./statistics";
import { FLAT_CARD, GLASS_PANEL, ParentPanel } from "./parent-shell";

/*
  «Огляд»: parents look in for ten seconds. The summary line says whether anything needs them,
  then «Статистика» (the teacher's feedback, skills, homework and the child's own week), the
  next lesson and open homework.
  No payments, ratings, reminders or comparisons with other children.
*/

/** «Вт, 15 груд.» on the next lesson card, and the calendar tile's «вт» / «груд». */
const shortLessonDay = new Intl.DateTimeFormat("uk-UA", {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const tileWeekday = new Intl.DateTimeFormat("uk-UA", { weekday: "short" });
const tileMonth = new Intl.DateTimeFormat("uk-UA", { month: "short" });
const dayMonth = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
const isoDate = (iso: string) => new Date(`${iso}T00:00:00`);

const days = (count: number) =>
  `${count} ${plural(count, "день", "дні", "днів")}`;

/** "go-getter-3-u4" → "Unit 4"; lessons made without a book have no unit. */
const unitOf = (lesson: Lesson) => {
  const number = lesson.unitId?.match(/-u(\d+)$/)?.[1];
  return number ? unitTitleFor(Number(number)) : null;
};

const LINK =
  "inline-flex items-center gap-1 self-start rounded-full text-sm font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:shadow-focus";

export const ParentOverview = ({ child }: { child: ChildData }) => {
  const [now] = useState(() => new Date());
  // On Monday the parents come to see how the week went: the summary is about last week,
  // read as of Sunday evening. The other blocks stay on this week.
  const monday = now.getDay() === 1;
  const summary = monday
    ? weekSummary(
        child,
        new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - 1,
          23,
          59,
          59,
        ),
        true,
      )
    : weekSummary(child, now);

  // Demo child only: fill in the teacher's feedback for the last held lesson once, if it has none.
  const { lesson: lastLesson, note: lastNote } = lastLessonNote(child, now);
  const demoLessonId =
    isDemoGroup(child.group) && lastLesson && !lastNote ? lastLesson.id : null;
  useEffect(() => {
    if (!demoLessonId || !lastLesson) return;
    fillDemoFeedback(
      child.student.id,
      child.group.id,
      demoLessonId,
      lastLesson.words ?? [],
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoLessonId]);

  // Demo child only: one added before the ten weeks of history gets them once (no test yet = old).
  const needsHistory =
    isDemoGroup(child.group) &&
    !child.state.feedback.some(
      (item) =>
        item.groupId === child.group.id &&
        item.studentNotes?.some(
          (note) =>
            note.studentId === child.student.id && (note as ParentNote).isTest,
        ),
    );
  useEffect(() => {
    if (needsHistory) fillDemoHistory(child.student.id, child.group.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsHistory]);

  // Demo child only: this week's lesson and homework, so «Тиждень» is never empty.
  const thisWeek = localDay(weekStart(now));
  const needsThisWeek =
    !needsHistory &&
    isDemoGroup(child.group) &&
    !child.state.feedback.some(
      (item) =>
        item.groupId === child.group.id &&
        item.studentNotes?.some(
          (note) => note.studentId === child.student.id,
        ) &&
        (child.state.lessons.find((lesson) => lesson.id === item.lessonId)
          ?.date ?? "") >= thisWeek,
    );
  useEffect(() => {
    if (!needsThisWeek) return;
    const latest = child.state.lessons
      .filter(
        (lesson) =>
          lesson.groupId === child.group.id && lesson.kind === "lesson",
      )
      .toSorted((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))[0];
    fillDemoThisWeek(child.student.id, child.group.id, latest);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsThisWeek]);

  return (
    <>
      <PageHeader title="Огляд" />
      <div className="-mt-4 grid items-start gap-4 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-3">
          <ParentGreeting
            now={now}
            name={child.student.name}
            summary={summary}
            lastWeek={monday}
          />
          <Statistics child={child} now={now} />
        </div>
        <div className="flex flex-col gap-4 lg:col-span-2">
          <NextLessonCard child={child} now={now} />
          <HomeworkAttention child={child} />
          <TeacherFeedback child={child} now={now} />
        </div>
      </div>
    </>
  );
};

/* ───────────── Потребує уваги · Домашні ───────────── */

/*
  Information only: which homework the child hasn't handed in yet, and whether anything is
  burning. No buttons, no reminders. Handed-in and checked homework lives in «Домашні».
  Nothing to show → no block at all: its absence is the signal.
*/
const MAX_ROWS = 3;

/** Deadline chip: overdue → red (pink), today/tomorrow → orange (peach), later → grey. */
const deadlineChip = (
  dueDate: string | null,
  left: number | null,
): [string, BadgeTone] => {
  if (left === null || !dueDate) return ["без терміну", "neutral"];
  if (left < 0) return ["термін минув", "pink"];
  if (left === 0) return ["сьогодні", "peach"];
  if (left === 1) return ["до завтра", "peach"];
  return left < 7
    ? [`через ${days(left)}`, "neutral"]
    : [`до ${dayMonth.format(isoDate(dueDate))}`, "neutral"];
};

const HomeworkAttention = ({ child }: { child: ChildData }) => {
  const open = unsubmittedHomework(child);
  if (open.length === 0) return null;

  const rows = open.map((lesson) => {
    const left = lesson.dueDate ? daysUntil(lesson.dueDate) : null;
    return { lesson, left, ...homeworkStatus(child, lesson) };
  });
  const shown = rows.slice(0, MAX_ROWS);
  const more = rows.length - shown.length;
  const homeworkHref = parentHref(child.student.id, "homework");

  return (
    <ParentPanel
      title="Потребує уваги · Домашні"
      icon={NotebookPen}
      tone="bg-pink-100 text-pink-700"
      action={
        <span
          aria-label={`Не здано: ${open.length}`}
          className="rounded-full bg-pink-100 px-2.5 py-0.5 text-sm font-bold text-pink-700 tabular-nums"
        >
          {open.length}
        </span>
      }
    >
      <ul className="flex flex-col gap-3">
        {shown.map(({ lesson, left, status, done, total }) => {
          const [chip, tone] = deadlineChip(lesson.dueDate, left);
          return (
            <li key={lesson.id}>
              {/* The row opens this homework in «Домашні»; it lifts a little on hover. */}
              <Link
                href={`${homeworkHref}#hw-${lesson.id}`}
                className={cn(
                  "flex items-center gap-4 p-4",
                  FLAT_CARD,
                  // Cards inside this block have a thin 1px outline.
                  "border",
                  "transition-[translate,box-shadow,border-color] duration-200 ease-out",
                  "hover:border-pink-700/40 hover:shadow-[0_10px_24px_-14px_rgb(163_36_90/0.45)] motion-safe:hover:-translate-y-0.5",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">{lesson.topic}</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink-muted">
                    {[
                      unitOf(lesson),
                      status === "progress"
                        ? total > 0
                          ? `в процесі, ${done} з ${total}`
                          : "в процесі"
                        : "не розпочато",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <Badge tone={tone}>{chip}</Badge>
              </Link>
            </li>
          );
        })}
      </ul>
      {more > 0 && (
        <Link href={homeworkHref} className={cn(LINK, "mt-4")}>
          Ще {more}
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </Link>
      )}
    </ParentPanel>
  );
};

/* ───────────── Наступний урок ───────────── */

/*
  Where a lesson sits in the programme: «Unit 3 · Clothes · урок 4 з 5».
  The number counts the group's class lessons in that unit by date. «з 5» is how many lessons
  of the unit the teacher has put in the schedule (the next one included, even if not planned
  yet); the unit's contents from the book win when she has added them.
  A lesson not planned yet continues the unit of the last one, or opens the next unit once
  the last one's lessons are all done.
*/
const programPath = (
  child: ChildData,
  next: NonNullable<ReturnType<typeof nextLesson>>,
) => {
  const classLessons = child.state.lessons
    .filter(
      (lesson) =>
        lesson.groupId === child.group.id &&
        lesson.kind === "lesson" &&
        lesson.date,
    )
    .toSorted((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const sectionsOf = (unitId: string) =>
    child.state.units[unitId]?.sections?.length ?? 0;

  let unitId = next.lesson?.unitId ?? null;
  let number = 0;
  if (next.lesson && unitId) {
    number =
      classLessons
        .filter((lesson) => lesson.unitId === unitId)
        .findIndex((lesson) => lesson.id === next.lesson?.id) + 1;
  } else if (!next.lesson) {
    unitId =
      classLessons.filter((lesson) => (lesson.date ?? "") < next.date).at(-1)
        ?.unitId ?? null;
    if (unitId) {
      number =
        classLessons.filter(
          (lesson) =>
            lesson.unitId === unitId && (lesson.date ?? "") < next.date,
        ).length + 1;
      const total = sectionsOf(unitId);
      const unitNumber = Number(unitId.match(/-u(\d+)$/)?.[1]);
      if (total > 0 && number > total && Number.isFinite(unitNumber)) {
        unitId = unitId.replace(/-u\d+$/, `-u${unitNumber + 1}`);
        number = 1;
      }
    }
  }

  // No unit at all (a lesson made without a book): its place among all the group's lessons.
  if (!unitId || number === 0) {
    const overall = next.lesson
      ? classLessons.findIndex((lesson) => lesson.id === next.lesson?.id) + 1
      : pastLessons(child).length + 1;
    return [next.lesson?.topic, `урок ${overall}`].filter(Boolean).join(" · ");
  }

  const unitNumber = unitId.match(/-u(\d+)$/)?.[1];
  const unit = unitNumber ? unitTitleFor(Number(unitNumber)) : null;
  const topic =
    child.state.units[unitId]?.topic ||
    next.lesson?.topic ||
    classLessons.findLast((lesson) => lesson.unitId === unitId)?.topic ||
    null;
  const planned = classLessons.filter((lesson) => lesson.unitId === unitId);
  const scheduled =
    planned.length +
    (next.lesson || planned.some((lesson) => lesson.date === next.date)
      ? 0
      : 1);
  const total = Math.max(sectionsOf(unitId) || scheduled, number);
  return [
    unit,
    topic && topic !== unit && !topic.startsWith(`${unit} `) ? topic : null,
    `урок ${number} з ${total}`,
  ]
    .filter(Boolean)
    .join(" · ");
};

const NextLessonCard = ({ child, now }: { child: ChildData; now: Date }) => {
  const next = nextLesson(child.group, child.state.lessons, now);

  // Information only, no buttons: a calendar tile, the day and time, and where it is in the programme.
  if (!next)
    return (
      <section aria-label="Наступний урок" className={GLASS_PANEL}>
        <p className="text-sm font-bold text-ink-muted">Наступний урок</p>
        <p className="mt-1 text-ink-muted">Вчителька ще не додала розклад.</p>
      </section>
    );

  const day = isoDate(next.date);
  // A white card like the others; lime only on the day of the lesson.
  const lessonDay = next.date === localDay(now);
  // The day before: still a white card, but the heading says it's tomorrow.
  const tomorrow = next.date === localDay(addDays(now, 1));
  return (
    <section
      aria-label="Наступний урок"
      className={cn(
        GLASS_PANEL,
        "flex items-center gap-5 p-5",
        lessonDay &&
          "border-lime-300 bg-lime-100 shadow-[0_10px_30px_-20px_rgb(77_90_12/0.35)]",
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "flex w-20 shrink-0 flex-col overflow-hidden rounded-2xl border-2 bg-surface-card text-center",
          lessonDay ? "border-lime-300" : "border-line",
        )}
      >
        <span
          className={cn(
            "py-1 text-xs font-bold uppercase",
            lessonDay ? "bg-lime-500 text-ink" : "bg-brand-600 text-white",
          )}
        >
          {tileWeekday.format(day)}
        </span>
        <span className="font-display text-3xl leading-tight font-bold text-ink">
          {day.getDate()}
        </span>
        <span className="pb-1.5 text-xs font-bold text-ink-muted">
          {tileMonth.format(day).replace(".", "")}
        </span>
      </div>
      <div className="min-w-0">
        <h2
          className={cn(
            "text-sm font-bold",
            lessonDay
              ? "text-lime-700"
              : tomorrow
                ? "text-brand-700"
                : "text-ink-muted",
          )}
        >
          {lessonDay
            ? "Урок сьогодні"
            : tomorrow
              ? "Урок завтра"
              : "Наступний урок"}
        </h2>
        <p className="font-display text-2xl font-bold text-ink">
          {lessonDay
            ? "Сьогодні"
            : tomorrow
              ? "Завтра"
              : capitalize(shortLessonDay.format(day))}
          {next.time && ` · ${next.time}`}
        </p>
        <p className="truncate text-sm font-semibold text-ink-muted">
          {programPath(child, next)}
        </p>
      </div>
    </section>
  );
};
