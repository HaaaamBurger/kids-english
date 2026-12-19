"use client";

/*
  «Детальний» view of «Статистика», switched off for now at the user's request: each skill by
  source (lessons, homework, tests), the last marked lessons and tests, and missed deadlines.
  To bring it back, render <Detailed child={child} stats={stats} /> behind a Toggle in Statistics.
*/

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { parentHref, SCORE_MAX, type ChildData } from "./parent-data";
import {
  formatMark,
  SKILLS,
  SOURCES,
  type MarkedLesson,
  type SkillStats,
} from "./skill-stats";
import { NoMarks } from "./statistics";

/** Marked lessons shown before the link to all of them. */
const MAX_LESSONS = 3;

const dayMonth = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});
const isoDate = (iso: string) => new Date(`${iso}T00:00:00`);

const LINK =
  "inline-flex items-center gap-1 self-start rounded-full text-sm font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:shadow-focus";

const SUBHEADING = "text-sm font-bold text-ink";

export const Detailed = ({
  child,
  stats,
}: {
  child: ChildData;
  stats: SkillStats;
}) => {
  const marked = [
    ...stats.lessons.map((item) => ({ ...item, test: false })),
    ...stats.tests.map((item) => ({ ...item, test: true })),
  ].toSorted((a, b) => b.date.localeCompare(a.date));
  const shown = marked.slice(0, MAX_LESSONS);
  const { missed } = stats.homework;

  return (
    <div className="flex flex-col gap-6">
      {SOURCES.every(
        ([source]) => Object.keys(stats.bySource[source]).length === 0,
      ) ? (
        <NoMarks />
      ) : (
        <section
          aria-label="Навички за джерелами"
          className="-mx-1 overflow-x-auto"
        >
          <table className="w-full min-w-[26rem] text-sm">
            <thead>
              <tr className="text-left text-xs font-bold text-ink-muted">
                <th scope="col" className="px-1 pb-2 font-bold">
                  Навичка
                </th>
                {SOURCES.map(([source, label]) => (
                  <th
                    key={source}
                    scope="col"
                    className="px-1 pb-2 text-right font-bold"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SKILLS.map(([skill, label]) => (
                <tr key={skill} className="border-t border-line">
                  <th
                    scope="row"
                    className="px-1 py-2.5 text-left font-bold text-ink"
                  >
                    {label}
                  </th>
                  {SOURCES.map(([source]) => {
                    const value = stats.bySource[source][skill];
                    return (
                      <td
                        key={source}
                        className="px-1 py-2.5 text-right font-bold text-ink tabular-nums"
                      >
                        {value === undefined ? (
                          <span className="text-ink-subtle">—</span>
                        ) : (
                          <MarkChip value={value} />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 px-1 text-xs font-semibold text-ink-subtle">
            Зірочки з {SCORE_MAX}. Домашні — частка правильних відповідей в
            іграх. Говоріння вчителька оцінює лише на уроках і контрольних.
          </p>
        </section>
      )}

      <section aria-label="Уроки й контрольні">
        <div className="flex items-center justify-between gap-3">
          <h3 className={SUBHEADING}>Уроки й контрольні</h3>
          {marked.length > MAX_LESSONS && (
            <Link
              href={parentHref(child.student.id, "lessons")}
              className={LINK}
            >
              Уроки і відгуки
              <ArrowRight
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.5}
              />
            </Link>
          )}
        </div>
        {shown.length === 0 ? (
          <p className="mt-2 text-ink-muted">
            Після першого уроку з оцінками тут з’являться зірочки за кожну
            навичку.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {shown.map((item) => (
              <MarkedRow key={item.lessonId} item={item} test={item.test} />
            ))}
          </ul>
        )}
      </section>

      {missed.length > 0 && (
        <section aria-label="Пропущені дедлайни">
          <h3 className={SUBHEADING}>Пропущені дедлайни</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {missed.map((item) => (
              <li key={item.lessonId}>
                <Link
                  href={`${parentHref(child.student.id, "homework")}#hw-${item.lessonId}`}
                  className="flex items-center justify-between gap-3 rounded-block bg-surface-muted px-4 py-3 text-sm transition-colors hover:bg-surface-disabled focus-visible:outline-none focus-visible:shadow-focus"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-ink">
                      {item.topic}
                    </span>
                    <span className="font-semibold text-ink-muted">
                      термін {dayMonth.format(isoDate(item.dueDate))}
                    </span>
                  </span>
                  <Badge tone={item.late ? "neutral" : "pink"}>
                    {item.late ? "здано пізніше" : "не здано"}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

/** A mark in the table: lime for a full 5, purple otherwise. */
const MarkChip = ({ value }: { value: number }) => (
  <Badge tone={value >= SCORE_MAX - 0.05 ? "lime" : "brand"}>
    {formatMark(value)}
  </Badge>
);

const MarkedRow = ({ item, test }: { item: MarkedLesson; test: boolean }) => (
  <li className="rounded-block bg-surface-muted/60 px-4 py-3">
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-sm font-semibold text-ink-muted">
        {dayMonth.format(isoDate(item.date))}
      </span>
      <span className="font-bold text-ink">{item.topic}</span>
      {test && <Badge tone="brand">Контрольна</Badge>}
    </div>
    {Object.keys(item.marks).length > 0 && (
      <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {/* Only the skills the teacher marked on this lesson; no dashes for the rest. */}
        {SKILLS.flatMap(([skill, label]) => {
          const value = item.marks[skill];
          return value === undefined
            ? []
            : [
                <div key={skill} className="flex items-center gap-1.5">
                  <dt className="font-semibold text-ink-muted">{label}</dt>
                  <dd className="font-bold text-ink tabular-nums">{value}</dd>
                </div>,
              ];
        })}
      </dl>
    )}
    {item.comment && <p className="mt-2 text-sm text-ink">«{item.comment}»</p>}
  </li>
);
