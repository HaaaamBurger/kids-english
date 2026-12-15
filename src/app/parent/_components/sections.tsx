"use client";

import type { ReactNode } from "react";
import { ChatThread } from "@/components/chat-thread";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { daysUntil, formatDueDate, relativeDue } from "@/lib/due-date";
import { KID_LEVELS, kidDictionary } from "@/lib/kid-dictionary";
import { formatSchedule, todayIso } from "@/lib/schedule";
import { scoreOf } from "@/lib/stickers";
import { wordProgressFor } from "@/lib/word-progress";
import { notesFor, useChild, type ChildData } from "./parent-data";
import { FLAT_CARD, GLASS_PANEL } from "./parent-shell";

const dayMonth = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

const Panel = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => <section className={cn(FLAT_CARD, "p-6", className)}>{children}</section>;

/** A section with nothing in it yet: one glass panel with a line of text. */
const Empty = ({ children }: { children: ReactNode }) => (
  <section className={GLASS_PANEL}>
    <p className="font-semibold text-ink-muted">{children}</p>
  </section>
);

/** Lists sit on a glass panel; every row is a flat card (DESIGN.md §2.1–2.2). */
const LIST = cn(GLASS_PANEL, "flex flex-col gap-3");

/** Renders a section once the child's data is in; the shell shows loading and "not found". */
const withChild = (Section: (props: { child: ChildData }) => ReactNode) => {
  const Page = () => {
    const { child } = useChild();
    return child ? <Section child={child} /> : null;
  };
  return Page;
};

const HomeworkSection = ({ child }: { child: ChildData }) => {
  const { state, student } = child;
  return (
    <>
      <PageHeader
        title="Домашні завдання"
        description="Усі домашні групи: що зроблено, що ще чекає і що відповіла вчителька."
      />
      {child.homework.length === 0 ? (
        <Empty>Домашніх ще не задавали.</Empty>
      ) : (
        <ul className={LIST}>
          {child.homework.map((lesson) => {
            const done = child.passedIds.has(lesson.id);
            const tries = state.completions.filter(
              (item) =>
                item.studentId === student.id && item.lessonId === lesson.id,
            );
            const best = tries
              .map((item) => scoreOf(item.results))
              .toSorted((a, b) => b.correct - a.correct)[0];
            const photos = state.photoSubmissions.find(
              (item) =>
                item.studentId === student.id && item.lessonId === lesson.id,
            );
            const left = lesson.dueDate ? daysUntil(lesson.dueDate) : null;
            return (
              // Rows of «Потребує уваги» on «Огляд» link here by this anchor.
              <li
                key={lesson.id}
                id={`hw-${lesson.id}`}
                className="scroll-mt-24"
              >
                <Panel className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">{lesson.topic}</p>
                    <p className="text-sm text-ink-muted">
                      {lesson.dueDate
                        ? `до ${formatDueDate(lesson.dueDate)}`
                        : "без терміну"}
                      {best &&
                        best.total > 0 &&
                        ` · найкраща спроба ${best.correct} з ${best.total}`}
                    </p>
                    {photos?.teacherNote && (
                      <p className="mt-2 rounded-block bg-brand-50 p-3 text-sm text-ink">
                        Вчителька про зошит: «{photos.teacherNote}»
                      </p>
                    )}
                  </div>
                  <Badge
                    tone={
                      done
                        ? "lime"
                        : left !== null && left < 0
                          ? "pink"
                          : "peach"
                    }
                  >
                    {done
                      ? "Зроблено ✓"
                      : left === null
                        ? "Чекає"
                        : relativeDue(left)}
                  </Badge>
                </Panel>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};

const LessonsSection = ({ child }: { child: ChildData }) => {
  const today = todayIso();
  const notes = new Map(notesFor(child).map((note) => [note.lessonId, note]));
  const lessons = child.state.lessons
    .filter(
      (lesson) => lesson.groupId === child.group.id && lesson.kind === "lesson",
    )
    .toSorted((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const schedule = formatSchedule(child.group);

  return (
    <>
      <PageHeader
        title="Уроки"
        description={
          schedule
            ? `Розклад групи: ${schedule}`
            : "Вчителька ще не додала розклад."
        }
      />
      {lessons.length === 0 ? (
        <Empty>Уроків ще не було.</Empty>
      ) : (
        <ul className={LIST}>
          {lessons.map((lesson) => {
            const note = notes.get(lesson.id);
            const upcoming = Boolean(lesson.date && lesson.date > today);
            return (
              <li key={lesson.id}>
                <Panel>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-bold text-ink">{lesson.topic}</p>
                    <p className="shrink-0 text-sm text-ink-muted">
                      {lesson.date
                        ? dayMonth.format(new Date(`${lesson.date}T00:00:00`))
                        : ""}
                      {upcoming && " · заплановано"}
                    </p>
                  </div>
                  {lesson.grammarTopic && (
                    <p className="text-sm text-ink-muted">
                      Граматика: {lesson.grammarTopic}
                    </p>
                  )}
                  {note?.text && (
                    <p className="mt-3 rounded-block bg-brand-50 p-4 text-ink">
                      «{note.text}»
                    </p>
                  )}
                </Panel>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};

const DictionarySection = ({ child }: { child: ChildData }) => {
  const { state, student, group } = child;
  const folders = kidDictionary(
    group.topics ?? [],
    wordProgressFor(
      state.lessons,
      state.completions.filter((item) => item.studentId === student.id),
      state.practices.filter((item) => item.studentId === student.id),
    ),
  );
  const words = folders.flatMap((folder) => folder.words);

  return (
    <>
      <PageHeader
        title="Словничок"
        description="Слова з уроків і як дитина їх знає за результатами ігор."
      />
      {words.length === 0 ? (
        <Empty>Слів поки немає: вони з’являться після перших уроків.</Empty>
      ) : (
        <div className={cn(GLASS_PANEL, "flex flex-col gap-4")}>
          <ul className="flex flex-wrap gap-2">
            {KID_LEVELS.map((level) => (
              <li
                key={level.level}
                className={cn(
                  "rounded-full border-2 px-3 py-1 text-sm font-bold text-ink",
                  level.chip,
                )}
              >
                {level.icon} {level.title}:{" "}
                {words.filter((word) => word.level === level.level).length}
              </li>
            ))}
          </ul>
          {folders.map((folder) => (
            <Panel key={folder.id}>
              <h2 className="font-display text-lg font-bold text-ink">
                {folder.title}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {folder.words.map((word) => {
                  const level = KID_LEVELS.find(
                    (item) => item.level === word.level,
                  );
                  return (
                    <li
                      key={word.term}
                      title={level?.title}
                      className={cn(
                        "rounded-full border-2 px-3 py-1 text-sm text-ink",
                        level?.chip,
                      )}
                    >
                      <span className="font-bold">{word.term}</span>
                      {word.translation && (
                        <span className="text-ink-muted">
                          {" "}
                          · {word.translation}
                        </span>
                      )}
                      <span className="sr-only"> ({level?.title})</span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
};

const ChatSection = ({ child }: { child: ChildData }) => (
  <>
    <PageHeader
      title="Чат з вчителькою"
      description={`${child.student.name} · група ${child.group.name}. Тестовий чат: повідомлення зберігаються лише в цьому браузері, вчителька бачить їх у «Вхідних».`}
    />
    <div className={cn(GLASS_PANEL, "max-w-3xl p-3")}>
      <ChatThread
        me="parent"
        studentId={child.student.id}
        groupId={child.group.id}
        messages={child.state.messages ?? []}
        otherName="Вчителька"
        emptyText="Тут ще немає повідомлень. Напишіть вчительці першими."
      />
    </div>
  </>
);

const SettingsSection = ({ child }: { child: ChildData }) => (
  <>
    <PageHeader title="Налаштування" />
    <section className={cn(GLASS_PANEL, "flex flex-col gap-2 text-ink")}>
      <p>
        Кабінет відкривається за особистим посиланням дитини, без пароля. Ми
        зберігаємо лише ім’я «{child.student.name}» і результати ігор, без
        прізвища й фото.
      </p>
      <p className="text-ink-muted">
        Якщо посилання потрапило не туди, попросіть вчительку зробити нове:
        старе одразу перестане працювати.
      </p>
    </section>
  </>
);

export const HomeworkPage = withChild(HomeworkSection);
export const LessonsPage = withChild(LessonsSection);
export const DictionaryPage = withChild(DictionarySection);
export const ChatPage = withChild(ChatSection);
export const SettingsPage = withChild(SettingsSection);
