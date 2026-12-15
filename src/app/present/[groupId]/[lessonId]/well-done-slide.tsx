"use client";

import { Asterisk, Sparkles } from "@/components/hero-doodles";
import { findGame } from "@/lib/catalog/games";
import { formatDueDate } from "@/lib/due-date";
import { useTeacherState, type Lesson } from "@/lib/teacher-store";
import { SlideCard } from "./slide-card";

const sameTopic = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The homework the class gets after this lesson: the group's homework on the same topic (the newest), else the
 * first one due after the lesson's day.
 */
const homeworkFor = (lesson: Lesson, lessons: Lesson[]): Lesson | undefined => {
  const homework = lessons.filter((item) => item.kind === "homework" && item.groupId === lesson.groupId);
  const onTopic = homework
    .filter((item) => sameTopic(item.topic, lesson.topic))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (onTopic || !lesson.date) return onTopic;
  const lessonDay = lesson.date;
  return homework
    .filter((item) => item.dueDate && item.dueDate > lessonDay)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))[0];
};

/** The last slide: a big «Well done!» for the class and the homework they take home. */
export const WellDoneSlide = ({ lesson }: { lesson: Lesson }) => {
  const { lessons } = useTeacherState();
  const homework = homeworkFor(lesson, lessons);

  return (
    <section aria-labelledby="well-done-title" className="grid h-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
      <div className="relative flex flex-col items-start gap-4">
        <p aria-hidden="true" className="text-6xl">
          🎉
        </p>
        <h1
          id="well-done-title"
          lang="en"
          className="font-display text-8xl leading-[0.95] font-bold"
          style={{ color: "var(--color-brand-600)" }}
        >
          Well done!
        </h1>
        <p className="text-3xl font-bold text-balance text-ink">Молодці! Сьогодні ви чудово попрацювали.</p>
        <p lang="en" className="rounded-full bg-brand-100 px-5 py-2 text-2xl font-bold text-brand-700">
          {lesson.topic}
        </p>
        <Sparkles className="-top-2 left-28 size-16 text-lime-500" />
        <Asterisk className="right-6 -bottom-6 size-14 rotate-12 text-brand-300" />
      </div>

      <HomeworkCard homework={homework} />
    </section>
  );
};

const HomeworkCard = ({ homework }: { homework: Lesson | undefined }) => (
  <SlideCard heading="h2" label="Домашнє завдання" emoji="🏠" className="mt-0 gap-5 px-8 pb-8">
    {homework ? <HomeworkDetails homework={homework} /> : (
      <p className="pr-20 text-2xl text-ink-muted">Домашнє завдання до цієї теми ще не задане.</p>
    )}
  </SlideCard>
);

const HomeworkDetails = ({ homework }: { homework: Lesson }) => {
  const games = homework.gameIds.map((id) => findGame(id)?.title).filter((title): title is string => Boolean(title));
  return (
    <>
      <div className="pr-20">
        <p lang="en" className="font-display text-4xl leading-tight font-bold text-ink">
          {homework.topic}
        </p>
        {homework.dueDate && (
          <p className="mt-2 text-2xl font-bold text-brand-700">до {formatDueDate(homework.dueDate)}</p>
        )}
      </div>
      {games.length > 0 && (
        <ul aria-label="Ігри вдома" className="flex flex-wrap gap-2">
          {games.map((title) => (
            <li key={title} className="rounded-full bg-surface-card px-4 py-1.5 text-xl font-bold text-ink shadow-[0_4px_0_rgb(0_0_0/0.12)]">
              🎮 {title}
            </li>
          ))}
        </ul>
      )}
      {homework.note && <p className="rounded-[18px] bg-surface-card px-5 py-3 text-2xl text-ink">{homework.note}</p>}
    </>
  );
};
