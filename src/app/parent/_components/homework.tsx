"use client";

import { AlarmClock, NotebookPen } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Select } from "@/components/ui/field";
import { findGame } from "@/lib/catalog/games";
import { cn } from "@/lib/cn";
import { daysUntil, formatDueDate, relativeDue } from "@/lib/due-date";
import { scoreOf } from "@/lib/stickers";
import type { Lesson } from "@/lib/teacher-store";
import { DateTile, unitOf } from "./lessons";
import {
  homeworkStatus,
  unsubmittedHomework,
  useChild,
  type ChildData,
  type HomeworkState,
} from "./parent-data";
import { FLAT_CARD, GLASS_PANEL, ParentPanel } from "./parent-shell";

/*
  «Домашні»: laid out like «Уроки і відгуки». On the left every homework of the group, newest
  deadline first, grouped by unit, with what the child has done. On the right the debts:
  homework past its deadline that the child hasn't handed in yet.
*/

const SMALL_SELECT =
  "field-sizing-content w-auto rounded-full border-line bg-surface-card py-1 pr-9 pl-3 text-sm font-bold [&+svg]:right-3 [&+svg]:size-4";

type Filter = "all" | "todo" | "done";
const FILTERS: [Filter, string][] = [
  ["all", "Усі домашні"],
  ["todo", "Треба зробити"],
  ["done", "Здані"],
];

const STATUS: Record<HomeworkState, { label: string; tone: BadgeTone }> = {
  new: { label: "Ще не почато", tone: "neutral" },
  progress: { label: "У процесі", tone: "sky" },
  submitted: { label: "Здано ✓", tone: "lime" },
  checked: { label: "Перевірено ✓", tone: "mint" },
};

const isDone = (status: HomeworkState) =>
  status === "submitted" || status === "checked";

const HomeworkSection = ({ child }: { child: ChildData }) => {
  const [filter, setFilter] = useState<Filter>("all");

  const shown = child.homework.filter((lesson) => {
    if (filter === "all") return true;
    const done = isDone(homeworkStatus(child, lesson).status);
    return filter === "done" ? done : !done;
  });

  // Consecutive homework of one unit share a heading, as on «Уроки і відгуки».
  const groups: { unit: string | null; lessons: Lesson[] }[] = [];
  for (const lesson of shown) {
    const unit = unitOf(lesson);
    const last = groups.at(-1);
    if (last && last.unit === unit) last.lessons.push(lesson);
    else groups.push({ unit, lessons: [lesson] });
  }

  const debts = unsubmittedHomework(child).filter(
    (lesson) => lesson.dueDate && daysUntil(lesson.dueDate) < 0,
  );

  return (
    <>
      <PageHeader title="Домашні завдання" />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          {child.homework.length === 0 ? (
            <section className={GLASS_PANEL}>
              <p className="font-semibold text-ink-muted">
                Домашніх ще не задавали.
              </p>
            </section>
          ) : (
            <ParentPanel
              title="Усі домашні"
              icon={NotebookPen}
              tone="bg-brand-100 text-brand-700"
              action={
                <Select
                  aria-label="Які домашні показати"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value as Filter)}
                  className={SMALL_SELECT}
                >
                  {FILTERS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              }
            >
              {groups.length === 0 ? (
                <p className="rounded-block bg-brand-50 px-4 py-3 text-sm font-semibold text-ink-muted">
                  {filter === "done"
                    ? "Зданих домашніх ще немає."
                    : "Усе зроблено, нічого не чекає."}
                </p>
              ) : (
                <div className="flex flex-col gap-6">
                  {groups.map((group, index) => (
                    <section
                      key={`${group.unit}-${index}`}
                      aria-label={group.unit ?? "Домашні"}
                    >
                      {group.unit && (
                        <h3 className="mb-3 text-sm font-bold tracking-wide text-ink-muted uppercase">
                          {group.unit}
                        </h3>
                      )}
                      <ul className="flex flex-col gap-3">
                        {group.lessons.map((lesson) => (
                          // Rows of «Потребує уваги» on «Огляд» link here by this anchor.
                          <li
                            key={lesson.id}
                            id={`hw-${lesson.id}`}
                            className="scroll-mt-24"
                          >
                            <HomeworkCard child={child} lesson={lesson} />
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </ParentPanel>
          )}
        </div>

        <ParentPanel
          title="Борги"
          icon={AlarmClock}
          tone="bg-pink-100 text-pink-700"
        >
          {debts.length === 0 ? (
            <p className="text-sm font-semibold text-ink-muted">
              Боргів немає: усе здано вчасно.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {debts.map((lesson) => {
                const { done, total } = homeworkStatus(child, lesson);
                return (
                  <li key={lesson.id}>
                    <a
                      href={`#hw-${lesson.id}`}
                      className={cn(
                        FLAT_CARD,
                        "flex items-center gap-4 p-4 transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus",
                      )}
                    >
                      {lesson.dueDate && <DateTile iso={lesson.dueDate} />}
                      <div className="min-w-0">
                        <p className="font-bold text-ink">{lesson.topic}</p>
                        <p className="text-sm font-semibold text-pink-700">
                          {lesson.dueDate &&
                            `термін минув ${formatDueDate(lesson.dueDate)}`}
                        </p>
                        {total > 0 && (
                          <p className="text-sm font-semibold text-ink-muted">
                            Зроблено {done} з {total}
                          </p>
                        )}
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </ParentPanel>
      </div>
    </>
  );
};

const HomeworkCard = ({
  child,
  lesson,
}: {
  child: ChildData;
  lesson: Lesson;
}) => {
  const { state, student } = child;
  const { status, done, total } = homeworkStatus(child, lesson);
  const tries = state.completions.filter(
    (item) => item.studentId === student.id && item.lessonId === lesson.id,
  );
  const played = new Set(
    tries.flatMap((item) =>
      item.results
        .filter((result) => result.total > 0)
        .map((result) => result.gameId),
    ),
  );
  const best = tries
    .map((item) => scoreOf(item.results))
    .toSorted((a, b) => b.correct - a.correct)[0];
  const photos = state.photoSubmissions.find(
    (item) => item.studentId === student.id && item.lessonId === lesson.id,
  );
  const left = lesson.dueDate ? daysUntil(lesson.dueDate) : null;
  const overdue = !isDone(status) && left !== null && left < 0;

  return (
    <article
      aria-label={lesson.topic}
      className={cn(FLAT_CARD, "flex gap-4 p-5")}
    >
      {lesson.dueDate && <DateTile iso={lesson.dueDate} />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="font-bold text-ink">{lesson.topic}</h4>
          <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>
          {overdue && <Badge tone="pink">Борг</Badge>}
        </div>
        <p className="text-sm font-semibold text-ink-muted">
          {lesson.dueDate
            ? `Здати до ${formatDueDate(lesson.dueDate)}${
                !isDone(status) && left !== null ? ` · ${relativeDue(left)}` : ""
              }`
            : "Без терміну"}
          {total > 0 && ` · зроблено ${done} з ${total}`}
          {best &&
            best.total > 0 &&
            ` · найкраща спроба ${best.correct} з ${best.total}`}
        </p>

        {(lesson.gameIds.length > 0 || lesson.writtenTask) && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {lesson.gameIds.map((id) => (
              <li key={id}>
                <Badge tone={played.has(id) ? "lime" : "neutral"}>
                  {played.has(id) ? "✓ " : ""}
                  {findGame(id)?.title ?? id}
                </Badge>
              </li>
            ))}
            {lesson.writtenTask && (
              <li>
                <Badge tone={photos ? "lime" : "neutral"}>
                  {photos ? "✓ " : ""}Письмове в зошиті
                </Badge>
              </li>
            )}
          </ul>
        )}

        {lesson.writtenTask && (
          <p className="mt-3 text-sm text-ink">
            <span className="font-bold">Письмово: </span>
            {lesson.writtenTask}
          </p>
        )}

        {photos?.teacherNote && (
          <blockquote className="mt-3 rounded-block bg-brand-50 p-4 font-semibold text-ink">
            Вчителька про зошит: «{photos.teacherNote}»
          </blockquote>
        )}
      </div>
    </article>
  );
};

export const HomeworkPage = () => {
  const { child } = useChild();
  return child ? <HomeworkSection child={child} /> : null;
};
