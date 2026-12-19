"use client";

import { Asterisk, Sparkles } from "@/components/hero-doodles";
import { findGame } from "@/lib/catalog/games";
import { formatDueDate } from "@/lib/due-date";
import Image from "next/image";
import { Check, GraduationCap } from "lucide-react";
import { useState } from "react";
import { giveWordsToKids, groupDictionary, lessonAllWords, lessonFolderTitle } from "@/lib/group-dictionary";
import { saveDictionary, useTeacherState, type Lesson } from "@/lib/teacher-store";
import { BOARD_BUTTON_PRIMARY } from "./lesson-board";
import { SlideCard } from "./slide-card";
import { useIsFestive } from "./slide-theme";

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
  const isFestive = useIsFestive();

  return (
    <section aria-labelledby="well-done-title" className="grid flex-1 items-center gap-10 grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
      <div className="relative flex flex-col items-start gap-4">
        {isFestive ? (
          <p aria-hidden="true" className="text-6xl">
            🎉
          </p>
        ) : (
          <Image src="/mascot/poses/yay-outline.png" alt="" width={897} height={926} className="h-64 w-auto" />
        )}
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
        {isFestive && (
          <>
            <Sparkles className="-top-2 left-28 size-16 text-lime-500" />
            <Asterisk className="right-6 -bottom-6 size-14 rotate-12 text-brand-300" />
          </>
        )}
      </div>

      <div className="flex flex-col gap-5">
        <HomeworkCard homework={homework} />
        <GiveWordsButton lesson={lesson} />
      </div>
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

/**
 * Every word of the lesson (the poster's and the songs') into the group's dictionary as one folder, open to the
 * children: they find it in «Мій словник» and learn it at home. Only for a lesson shown to a group.
 */
const GiveWordsButton = ({ lesson }: { lesson: Lesson }) => {
  const state = useTeacherState();
  const [isGiven, setIsGiven] = useState(false);
  const group = state.groups.find((item) => item.id === lesson.groupId);
  const words = lessonAllWords(lesson);
  if (!group || words.length === 0) return null;

  const title = lessonFolderTitle(lesson.topic);
  const give = () => {
    const { dictionary } = groupDictionary(state, group);
    saveDictionary(group.id, giveWordsToKids(dictionary, title, words));
    setIsGiven(true);
  };

  if (isGiven) {
    return (
      <p role="status" className="flex items-center gap-2 rounded-[18px] bg-lime-300 px-5 py-3 text-xl font-bold text-ink">
        <Check aria-hidden="true" className="size-6 shrink-0" strokeWidth={3} />
        Готово: «{title}» уже в «Мій словник» у дітей групи «{group.name}»
      </p>
    );
  }

  return (
    <button type="button" onClick={give} className={`${BOARD_BUTTON_PRIMARY} self-start`}>
      <GraduationCap aria-hidden="true" className="size-5" strokeWidth={2.5} />
      Задати вчити всі слова уроку ({words.length})
    </button>
  );
};
