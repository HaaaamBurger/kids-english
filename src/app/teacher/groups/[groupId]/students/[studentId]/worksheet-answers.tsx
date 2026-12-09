"use client";

import { Card } from "@/components/ui/card";
import { WorksheetSheet } from "@/components/worksheet-sheet";
import type { Lesson, LessonCompletion } from "@/lib/teacher-store";

const dayFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

/** What the child wrote in worksheets: the last try of each, on the page itself. */
export const WorksheetAnswers = ({
  completions,
  lessons,
}: {
  completions: LessonCompletion[];
  lessons: Lesson[];
}) => {
  const latest = new Map<
    string,
    { completion: LessonCompletion; lesson: Lesson; index: number }
  >();
  completions
    .toSorted((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    .forEach((completion) => {
      const lesson = lessons.find((item) => item.id === completion.lessonId);
      if (!lesson) return;
      completion.worksheets?.forEach((_, index) =>
        latest.set(`${lesson.id}:${completion.worksheets?.[index]?.worksheetId}`, {
          completion,
          lesson,
          index,
        }),
      );
    });
  const rows = [...latest.values()].toReversed();
  if (rows.length === 0) return null;

  return (
    <Card className="p-6">
      <h2 className="font-display text-xl font-bold text-ink">Воркшіти</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {rows.map(({ completion, lesson, index }) => {
          const result = completion.worksheets?.[index];
          const sheet = lesson.worksheets?.find(
            (item) => item.id === result?.worksheetId,
          );
          if (!result) return null;
          return (
            <li
              key={`${lesson.id}:${result.worksheetId}`}
              className="rounded-[14px] bg-surface-muted px-4 py-2.5"
            >
              <details>
                <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3 font-bold text-ink focus-visible:outline-none focus-visible:shadow-focus">
                  {result.title}
                  <span className="text-sm font-normal text-ink-muted">
                    {lesson.topic} ·{" "}
                    {dayFormatter.format(new Date(completion.finishedAt))}
                    {result.total > 0 &&
                      ` · правильно ${result.correct} з ${result.total}`}
                  </span>
                </summary>
                {sheet ? (
                  <div className="mt-3">
                    <WorksheetSheet
                      title={sheet.title}
                      pages={sheet.pages}
                      values={result.answers}
                      checked
                    />
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-ink-muted">
                    Воркшіт прибрали з уроку.
                  </p>
                )}
              </details>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};
