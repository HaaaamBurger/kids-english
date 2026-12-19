"use client";

import { ArrowRight, ChartColumn, MessageSquareQuote } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Select } from "@/components/ui/field";
import { Stat } from "@/components/ui/stat";
import { unitTitleFor } from "@/lib/book-import";
import { cn } from "@/lib/cn";
import type { Lesson } from "@/lib/teacher-store";
import { lastLessonNote, parentHref, type ChildData } from "./parent-data";
import { ParentPanel } from "./parent-shell";
import { SkillCharts } from "./skill-charts";
import {
  PERIODS,
  periodStart,
  skillStats,
  type Period,
  type SkillStats,
} from "./skill-stats";

/*
  «Статистика»: the teacher's marks and homework in one block; her comment is its own block.
  The four skills on average, homework done and deadlines missed. «Детальний» is off for now:
  its code waits in statistics-detailed.tsx.
  No ratings against other children, no red: a low mark is shown, never scolded.
*/

const dayMonth = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});
const isoDate = (iso: string) => new Date(`${iso}T00:00:00`);

/** "go-getter-3-u4" → "Unit 4 · Food"; lessons made without a book have no unit. */
const unitAndTopic = (lesson: Lesson) => {
  const number = lesson.unitId?.match(/-u(\d+)$/)?.[1];
  const unit = number ? unitTitleFor(Number(number)) : null;
  return unit && !lesson.topic.startsWith(unit)
    ? `${unit} · ${lesson.topic}`
    : lesson.topic;
};

const LINK =
  "inline-flex items-center gap-1 self-start rounded-full text-sm font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:shadow-focus";

/** The shared dropdown, compact for a card toolbar: the same as in the teacher's cabinet. */
const SMALL_SELECT =
  "w-full rounded-full border-line bg-surface-card py-1 pr-9 pl-3 text-sm font-bold [&+svg]:right-3 [&+svg]:size-4";

export const Statistics = ({ child, now }: { child: ChildData; now: Date }) => {
  const [period, setPeriod] = useState<Period>("month");
  const stats = skillStats(child, now, period);
  const since = periodStart(child, now, period);
  const periodName =
    period === "week"
      ? "Цей тиждень"
      : period === "month"
        ? "Останні 30 днів"
        : "Весь час навчання";

  return (
    <ParentPanel
      title="Статистика"
      icon={ChartColumn}
      tone="bg-brand-100 text-brand-700"
    >
      {/* Marks, homework and deadlines all count over the chosen period. */}
      <div className="-mt-1 mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink-muted">
          {periodName} · з {dayMonth.format(isoDate(since))}
        </p>
        <Select
          aria-label="Період"
          value={period}
          onChange={(event) => setPeriod(event.target.value as Period)}
          className={cn(SMALL_SELECT, "field-sizing-content w-auto")}
        >
          {PERIODS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      <General stats={stats} />
    </ParentPanel>
  );
};

/** No marks in the chosen period: say so instead of a grid of dashes. */
export const NoMarks = () => (
  <p className="rounded-block bg-brand-50 px-4 py-3 text-sm font-semibold text-ink-muted">
    За цей період оцінок ще немає. Вони з’являться після уроку чи виконаного
    домашнього — або оберіть «Місяць» чи «Весь час».
  </p>
);

/* ───────────── Загальний ───────────── */

const General = ({ stats }: { stats: SkillStats }) => {
  const { homework } = stats;

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Навички">
        {Object.keys(stats.overall).length === 0 ? (
          <NoMarks />
        ) : (
          <>
            <SkillCharts overall={stats.overall} bySource={stats.bySource} />
          </>
        )}
      </section>

      <ul className="grid gap-3 sm:grid-cols-2">
        <Stat
          as="li"
          label="Домашні виконано"
          note={
            homework.counted === 0
              ? "у цей період термінів не було"
              : `${homework.done} з ${homework.counted}`
          }
        >
          {homework.percent === null ? "—" : `${homework.percent}%`}
        </Stat>
        <Stat
          as="li"
          label="Пропущені дедлайни"
          note={homework.missed.length === 0 ? "усе вчасно" : "див. «Домашні»"}
          tone={homework.missed.length > 0 ? "pink" : "default"}
        >
          {homework.missed.length}
        </Stat>
      </ul>
    </div>
  );
};

/* ───────────── Відгук вчительки ───────────── */

/*
  Its own block on the right: the teacher's comment on the last lesson that took place (never an
  older one). Her stars are in «Статистика».
*/
export const TeacherFeedback = ({
  child,
  now,
}: {
  child: ChildData;
  now: Date;
}) => {
  const { lesson, note } = lastLessonNote(child, now);

  return (
    <ParentPanel
      title="Відгук вчительки"
      icon={MessageSquareQuote}
      tone="bg-brand-100 text-brand-700"
      action={
        lesson && (
          <Link href={parentHref(child.student.id, "lessons")} className={LINK}>
            Уроки і відгуки
            <ArrowRight
              aria-hidden="true"
              className="size-4"
              strokeWidth={2.5}
            />
          </Link>
        )
      }
    >
      {lesson && (
        <p className="-mt-2 text-sm font-semibold text-ink-muted">
          {lesson.date && dayMonth.format(isoDate(lesson.date))}
          {" · "}
          {unitAndTopic(lesson)}
        </p>
      )}

      {note?.text ? (
        <blockquote className="mt-3 rounded-block bg-brand-50 p-4 font-semibold text-ink">
          «{note.text}»
        </blockquote>
      ) : (
        <p className="mt-2 text-ink-muted">
          {lesson
            ? "Вчителька ще не залишила відгук про цей урок. Щойно залишить, він з’явиться тут."
            : "Після уроку тут з’явиться, що вдалося і що варто повторити."}
        </p>
      )}
    </ParentPanel>
  );
};
