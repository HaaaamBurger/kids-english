"use client";

import { CalendarClock, CalendarDays } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/field";
import { unitTitleFor } from "@/lib/book-import";
import { cn } from "@/lib/cn";
import { formatSchedule, todayIso } from "@/lib/schedule";
import type { Lesson } from "@/lib/teacher-store";
import {
  notesFor,
  pastLessons,
  SCORE_MAX,
  useChild,
  type ChildData,
  type LessonNote,
} from "./parent-data";
import { FLAT_CARD, GLASS_PANEL, ParentPanel } from "./parent-shell";

/*
  «Уроки і відгуки»: every class lesson of the group, newest first, grouped by unit, with the
  whole feedback the teacher left this child after it — her note, the marks for the lesson,
  words to repeat. Planned lessons sit on top.
  Information only: nothing to click, no ratings against other children.
*/

const dayMonth = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});
const tileWeekday = new Intl.DateTimeFormat("uk-UA", { weekday: "short" });
const tileMonth = new Intl.DateTimeFormat("uk-UA", { month: "short" });
const isoDate = (iso: string) => new Date(`${iso}T00:00:00`);

/** The shared dropdown, compact for a toolbar: the same as in «Статистика». */
const SMALL_SELECT =
  "field-sizing-content w-auto rounded-full border-line bg-surface-card py-1 pr-9 pl-3 text-sm font-bold [&+svg]:right-3 [&+svg]:size-4";

type Filter = "all" | "feedback" | "tests";
const FILTERS: [Filter, string][] = [
  ["all", "Усі уроки"],
  ["feedback", "З відгуком"],
  ["tests", "Контрольні"],
];

/** "go-getter-3-u4" → "Unit 4"; lessons made without a book have no unit. */
export const unitOf = (lesson: Lesson) => {
  const number = lesson.unitId?.match(/-u(\d+)$/)?.[1];
  return number ? unitTitleFor(Number(number)) : null;
};

const formatMark = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1).replace(".", ",");

const LessonsSection = ({ child }: { child: ChildData }) => {
  const [filter, setFilter] = useState<Filter>("all");
  const today = todayIso();
  const notes = new Map(notesFor(child).map((note) => [note.lessonId, note]));
  const schedule = formatSchedule(child.group);

  const upcoming = child.state.lessons
    .filter(
      (lesson) =>
        lesson.groupId === child.group.id &&
        lesson.kind === "lesson" &&
        lesson.date &&
        lesson.date > today,
    )
    .toSorted((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));

  const past = pastLessons(child).filter((lesson) => {
    const note = notes.get(lesson.id);
    if (filter === "feedback") return Boolean(note);
    if (filter === "tests") return Boolean(note?.isTest);
    return true;
  });

  // Consecutive lessons of one unit share a heading; the list stays newest first.
  const groups: { unit: string | null; lessons: Lesson[] }[] = [];
  for (const lesson of past) {
    const unit = unitOf(lesson);
    const last = groups.at(-1);
    if (last && last.unit === unit) last.lessons.push(lesson);
    else groups.push({ unit, lessons: [lesson] });
  }

  const hasAny = pastLessons(child).length > 0;

  return (
    <>
      <PageHeader
        title="Уроки і Відгуки"
        description={
          schedule
            ? `Розклад групи: ${schedule}. Після кожного уроку тут з’являється відгук вчительки.`
            : "Вчителька ще не додала розклад."
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          {!hasAny ? (
            <section className={GLASS_PANEL}>
              <p className="font-semibold text-ink-muted">
                Уроків ще не було. Після першого тут з’явиться відгук
                вчительки.
              </p>
            </section>
          ) : (
            <ParentPanel
              title="Минулі уроки"
              icon={CalendarDays}
              tone="bg-brand-100 text-brand-700"
              action={
                <Select
                  aria-label="Які уроки показати"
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
                  {filter === "tests"
                    ? "Контрольних ще не було."
                    : "Відгуків ще немає."}
                </p>
              ) : (
                <div className="flex flex-col gap-6">
                  {groups.map((group, index) => (
                    <section
                      key={`${group.unit}-${index}`}
                      aria-label={group.unit ?? "Уроки"}
                    >
                      {group.unit && (
                        <h3 className="mb-3 text-sm font-bold tracking-wide text-ink-muted uppercase">
                          {group.unit}
                        </h3>
                      )}
                      <ul className="flex flex-col gap-3">
                        {group.lessons.map((lesson) => (
                          <li
                            key={lesson.id}
                            id={`lesson-${lesson.id}`}
                            className="scroll-mt-24"
                          >
                            <LessonCard
                              lesson={lesson}
                              note={notes.get(lesson.id) ?? null}
                            />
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
          title="Заплановані"
          icon={CalendarClock}
          tone="bg-lime-100 text-lime-700"
        >
          {upcoming.length === 0 ? (
            <p className="text-sm font-semibold text-ink-muted">
              Вчителька ще не запланувала наступні уроки.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {upcoming.map((lesson) => (
                <li
                  key={lesson.id}
                  className={cn(FLAT_CARD, "flex items-center gap-4 p-4")}
                >
                  <DateTile iso={lesson.date ?? today} />
                  <div className="min-w-0">
                    <p className="font-bold text-ink">{lesson.topic}</p>
                    <p className="text-sm font-semibold text-ink-muted">
                      {[
                        unitOf(lesson),
                        child.group.scheduleTime,
                        lesson.grammarTopic,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ParentPanel>
      </div>
    </>
  );
};

/** The calendar tile of «Наступний урок», small. */
export const DateTile = ({ iso }: { iso: string }) => {
  const day = isoDate(iso);
  return (
    <div
      aria-hidden="true"
      className="flex w-14 shrink-0 flex-col self-start overflow-hidden rounded-xl border-2 border-line bg-surface-card text-center"
    >
      <span className="bg-brand-600 py-0.5 text-[0.65rem] font-bold text-white uppercase">
        {tileWeekday.format(day)}
      </span>
      <span className="font-display text-xl leading-tight font-bold text-ink">
        {day.getDate()}
      </span>
      <span className="pb-1 text-[0.65rem] font-bold text-ink-muted">
        {tileMonth.format(day).replace(".", "")}
      </span>
    </div>
  );
};

const LessonCard = ({
  lesson,
  note,
}: {
  lesson: Lesson;
  note: LessonNote | null;
}) => {
  const average =
    note && note.scores.length > 0
      ? note.scores.reduce((sum, [, value]) => sum + value, 0) /
        note.scores.length
      : null;

  return (
    <article
      aria-label={`${lesson.topic}, ${lesson.date ? dayMonth.format(isoDate(lesson.date)) : ""}`}
      className={cn(FLAT_CARD, "flex gap-4 p-5")}
    >
      {lesson.date && <DateTile iso={lesson.date} />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="font-bold text-ink">{lesson.topic}</h4>
          {note?.isTest && <Badge tone="peach">Контрольна</Badge>}
        </div>
        {lesson.grammarTopic && (
          <p className="text-sm font-semibold text-ink-muted">
            Граматика: {lesson.grammarTopic}
          </p>
        )}

        {!note ? (
          <p className="mt-2 text-sm text-ink-muted">
            Відгуку про цей урок немає.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {note.scores.length > 0 && (
              <section aria-label="Бали за урок">
                <p className="mb-1.5 text-xs font-bold text-ink-muted">
                  Бали за урок
                  {average !== null &&
                    ` · у середньому ${formatMark(average)} з ${SCORE_MAX}`}
                </p>
                <ul className="flex flex-wrap gap-2">
                  {note.scores.map(([label, value]) => (
                    <li key={label}>
                      <Badge tone="brand">
                        {label}{" "}
                        <span className="ml-1 tabular-nums">
                          {formatMark(value)}/{SCORE_MAX}
                        </span>
                      </Badge>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {note.text && (
              <blockquote className="rounded-block bg-brand-50 p-4 font-semibold text-ink">
                «{note.text}»
              </blockquote>
            )}

            {note.repeatWords.length > 0 && (
              <section aria-label="Повторити вдома">
                <p className="mb-1.5 text-xs font-bold text-ink-muted">
                  Повторити вдома
                </p>
                <ul className="flex flex-wrap gap-2">
                  {note.repeatWords.map((word) => (
                    <li key={word}>
                      <Badge tone="lime">{word}</Badge>
                    </li>
                  ))}
                </ul>
              </section>
            )}

          </div>
        )}
      </div>
    </article>
  );
};

export const LessonsPage = () => {
  const { child } = useChild();
  return child ? <LessonsSection child={child} /> : null;
};
