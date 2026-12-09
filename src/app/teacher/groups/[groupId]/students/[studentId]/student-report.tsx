"use client";

import { useParams, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { daysUntil, formatDueDate } from "@/lib/due-date";
import { plural } from "@/lib/plural";
import {
  activeDays,
  averageDurationMs,
  bestStreak,
  currentStreak,
  formatDuration,
  lastDays,
  localDay,
  sessionsOf,
  teacherNotesFor,
  type Session,
} from "@/lib/student-stats";
import { useIsClient, useTeacherState, type Lesson } from "@/lib/teacher-store";
import { wordProgressFor, type WordProgress } from "@/lib/word-progress";
import { DeleteStudentButton } from "../../_components/delete-student-button";
import { PersonalLinkCard } from "./personal-link-card";
import { WorksheetAnswers } from "./worksheet-answers";

const STRIP_DAYS = 21;

const dayFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});
const dateTimeFormatter = new Intl.DateTimeFormat("uk-UA", {
  weekday: "short",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

/** Everything about one child in one place, so the group page can stay short. Only the teacher sees it. */
export const StudentReport = () => {
  const { groupId, studentId } = useParams<{
    groupId: string;
    studentId: string;
  }>();
  const { groups, students, lessons, completions, practices, feedback } =
    useTeacherState();
  const router = useRouter();
  const isClient = useIsClient();

  if (!isClient) return null;

  const group = groups.find((item) => item.id === groupId);
  const student = students.find(
    (item) => item.id === studentId && item.groupId === groupId,
  );
  if (!group || !student) {
    return (
      <PageHeader
        title="Учня не знайдено"
        back={{ href: `/teacher/groups/${groupId}`, label: "До групи" }}
      />
    );
  }

  const mine = completions.filter((item) => item.studentId === student.id);
  const myPractices = practices.filter((item) => item.studentId === student.id);
  const sessions = sessionsOf(mine, myPractices);
  const days = activeDays(sessions);
  const streak = currentStreak(days);
  const best = bestStreak(days);
  const average = averageDurationMs(sessions);
  const words = wordProgressFor(lessons, mine, myPractices);
  const understands = words.filter((word) => word.level !== "learning");
  const struggles = words
    .filter((word) => word.level === "learning")
    .toSorted((a, b) => b.wrong - a.wrong);
  const homework = lessons
    .filter(
      (lesson) => lesson.groupId === group.id && lesson.kind === "homework",
    )
    .toSorted((a, b) => (b.dueDate ?? "").localeCompare(a.dueDate ?? ""));
  const passedIds = new Set(
    mine.filter((item) => item.stickerId !== "").map((item) => item.lessonId),
  );
  const homeworkDone = homework.filter((lesson) =>
    passedIds.has(lesson.id),
  ).length;
  const last = sessions[0];

  return (
    <>
      <PageHeader
        title={student.name}
        description={`Група «${group.name}» · з ${dayFormatter.format(new Date(student.joinedAt))}. Цю сторінку бачите лише ви.`}
        back={{ href: `/teacher/groups/${group.id}`, label: group.name }}
        actions={
          <div className="flex items-center gap-3">
            <DeleteStudentButton
              student={student}
              onDeleted={() => router.push(`/teacher/groups/${group.id}`)}
            />
            <GroupAvatar avatar={student.avatar} size="lg" />
          </div>
        }
      />

      <div className="flex flex-col gap-6 pb-10">
        <PersonalLinkCard student={student} />

        <ul className="grid grid-cols-4 gap-4">
          <Stat icon="🕐" label="Востаннє грали">
            {last
              ? dayFormatter.format(new Date(last.finishedAt))
              : "Ще не грали"}
          </Stat>
          <Stat icon="🔥" label={`Днів поспіль · рекорд ${best}`}>
            {streak} {plural(streak, "день", "дні", "днів")}
          </Stat>
          <Stat icon="⏱️" label="В середньому за раз">
            {average === null ? "Ще немає даних" : formatDuration(average)}
          </Stat>
          <Stat icon="🎒" label="Домашніх здано">
            {homeworkDone} з {homework.length}
          </Stat>
        </ul>

        <Card className="p-6">
          <h2 className="font-display text-xl font-bold text-ink">
            Активність за 3 тижні
          </h2>
          <ActivityStrip days={days} />
        </Card>

        <div className="grid grid-cols-2 gap-6">
          <WordsCard
            title="Плутає"
            hint="Помилка була останнього разу. Варто повторити на уроці."
            tone="peach"
            words={struggles}
            empty="Немає слів, які плутає. 🎉"
            showMistakes
          />
          <WordsCard
            title="Розуміє"
            hint="Останнього разу без помилок. 💎 — двічі поспіль."
            tone="lime"
            words={understands}
            empty="Поки немає. Слова з’являться після перших ігор."
          />
        </div>

        <Card className="p-6">
          <h2 className="font-display text-xl font-bold text-ink">
            Ваші відгуки після уроків
          </h2>
          {teacherNotesFor(student.id, feedback, lessons).length === 0 ? (
            <p className="mt-3 text-ink-muted">
              Поки немає. Після уроку натисніть «Як пройшов урок?» на картці
              уроку й напишіть кожному учню окремо.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {teacherNotesFor(student.id, feedback, lessons).map((note) => (
                <li
                  key={note.lessonId}
                  className="rounded-[14px] bg-surface-muted px-4 py-2.5"
                >
                  <p className="text-sm text-ink-muted">
                    {dayFormatter.format(new Date(note.createdAt))} ·{" "}
                    {note.topic}
                  </p>
                  <p className="text-ink">{note.text}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-xl font-bold text-ink">Домашні</h2>
          {homework.length === 0 ? (
            <p className="mt-3 text-ink-muted">Домашніх ще не було.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {homework.map((lesson) => (
                <HomeworkRow
                  key={lesson.id}
                  lesson={lesson}
                  passed={passedIds.has(lesson.id)}
                  tried={mine.some((item) => item.lessonId === lesson.id)}
                />
              ))}
            </ul>
          )}
        </Card>

        <WorksheetAnswers completions={mine} lessons={lessons} />

        <Card className="p-6">
          <h2 className="font-display text-xl font-bold text-ink">
            Коли грали
          </h2>
          {sessions.length === 0 ? (
            <p className="mt-3 text-ink-muted">Ще жодної гри.</p>
          ) : (
            <ul className="mt-3 flex flex-col divide-y-2 divide-line">
              {sessions.map((session) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  lessons={lessons}
                />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
};

const Stat = ({
  icon,
  label,
  children,
}: {
  icon: string;
  label: string;
  children: ReactNode;
}) => (
  <li className="flex flex-col gap-1 rounded-card border-2 border-line bg-surface-card p-5">
    <span aria-hidden="true" className="text-2xl">
      {icon}
    </span>
    <span className="font-display text-2xl font-bold text-ink tabular-nums">
      {children}
    </span>
    <span className="text-sm text-ink-muted">{label}</span>
  </li>
);

const ActivityStrip = ({ days }: { days: Set<string> }) => {
  const strip = lastDays(STRIP_DAYS);
  const played = strip.filter((day) => days.has(localDay(day))).length;
  return (
    <>
      <p className="mt-1 text-sm text-ink-muted">
        Грали {played} з {STRIP_DAYS}{" "}
        {plural(STRIP_DAYS, "дня", "днів", "днів")}.
      </p>
      <ol className="mt-4 grid grid-cols-[repeat(21,minmax(0,1fr))] gap-1.5">
        {strip.map((day) => {
          const active = days.has(localDay(day));
          return (
            <li
              key={localDay(day)}
              className="flex flex-col items-center gap-1"
            >
              <span
                className={cn(
                  "aspect-square w-full rounded-[6px] border-2",
                  active
                    ? "border-lime-700/50 bg-lime-300"
                    : "border-line bg-surface-muted",
                )}
              />
              <span
                aria-hidden="true"
                className="text-[11px] text-ink-muted tabular-nums"
              >
                {day.getDate()}
              </span>
              <span className="sr-only">
                {dayFormatter.format(day)}: {active ? "грали" : "не грали"}
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
};

type WordsCardProps = {
  title: string;
  hint: string;
  tone: "peach" | "lime";
  words: WordProgress[];
  empty: string;
  showMistakes?: boolean;
};

const WordsCard = ({
  title,
  hint,
  tone,
  words,
  empty,
  showMistakes = false,
}: WordsCardProps) => (
  <Card className="p-6">
    <h2 className="font-display text-xl font-bold text-ink">
      {title}{" "}
      <span className="text-ink-muted tabular-nums">({words.length})</span>
    </h2>
    <p className="mt-1 text-sm text-ink-muted">{hint}</p>
    {words.length === 0 ? (
      <p className="mt-3 text-ink-muted">{empty}</p>
    ) : (
      <ul className="mt-3 flex flex-col gap-1.5">
        {words.map((word) => (
          <li
            key={word.term}
            className={cn(
              "flex items-baseline justify-between gap-3 rounded-[12px] px-3 py-2",
              tone === "peach" ? "bg-peach-100" : "bg-lime-100",
            )}
          >
            <span className="min-w-0">
              <span lang="en" className="font-bold text-ink">
                {word.level === "master" && (
                  <span aria-label="Майстер">💎 </span>
                )}
                {word.term}
              </span>
              {word.translation && (
                <span className="text-ink-muted"> — {word.translation}</span>
              )}
            </span>
            {showMistakes && (
              <span className="shrink-0 text-xs font-bold text-peach-700 tabular-nums">
                помилок: {word.wrong} з {word.seen}
              </span>
            )}
          </li>
        ))}
      </ul>
    )}
  </Card>
);

const HomeworkRow = ({
  lesson,
  passed,
  tried,
}: {
  lesson: Lesson;
  passed: boolean;
  tried: boolean;
}) => {
  const overdue = lesson.dueDate ? daysUntil(lesson.dueDate) < 0 : false;
  return (
    <li className="flex items-center justify-between gap-3 rounded-[14px] bg-surface-muted px-4 py-2.5">
      <span className="min-w-0">
        <span className="block font-bold text-ink">{lesson.topic}</span>
        {lesson.dueDate && (
          <span className="block text-sm text-ink-muted">
            до {formatDueDate(lesson.dueDate)}
          </span>
        )}
      </span>
      {passed ? (
        <Badge tone="lime">✓ Здано</Badge>
      ) : tried ? (
        <Badge tone="peach">Пробували, без скарбу</Badge>
      ) : overdue ? (
        <Badge tone="pink">Не здано</Badge>
      ) : (
        <Badge tone="neutral">Ще не робили</Badge>
      )}
    </li>
  );
};

const SessionRow = ({
  session,
  lessons,
}: {
  session: Session;
  lessons: Lesson[];
}) => {
  const lesson = lessons.find((item) => item.id === session.lessonId);
  const title = session.live
    ? `На уроці з пристрою${lesson ? `: ${lesson.topic}` : ""}`
    : session.kind === "practice"
      ? "Тренування слів"
      : (lesson?.topic ?? "Завдання видалене");
  return (
    <li className="flex items-center gap-4 py-3">
      <span className="w-52 shrink-0 text-sm text-ink-muted first-letter:uppercase">
        {dateTimeFormatter.format(new Date(session.finishedAt))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-ink">{title}</span>
        <span className="block text-sm text-ink-muted">
          {session.total > 0
            ? `З першого разу ${session.correct} з ${session.total}`
            : "Картки, самоперевірка"}
          {session.durationMs ? ` · ${formatDuration(session.durationMs)}` : ""}
          {session.mistakes.length > 0 &&
            ` · плутали: ${session.mistakes.slice(0, 4).join(", ")}`}
        </span>
      </span>
      {session.live ? (
        <Badge tone="brand">На уроці</Badge>
      ) : session.kind === "practice" ? (
        <Badge tone="sky">Тренування</Badge>
      ) : session.passed ? (
        <Badge tone="lime">Скарб</Badge>
      ) : (
        <Badge tone="peach">Без скарбу</Badge>
      )}
    </li>
  );
};
