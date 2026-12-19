"use client";

import { Check, LogOut, Play, Volume2, X } from "lucide-react";
import Link from "next/link";
import { MeetingLink } from "@/components/meeting-link";
import { LiveLessonButton } from "./live/live-answer";
import { NoticeBell } from "./notice-bell";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { KubikPixel } from "@/components/kubik-pixel";
import {
  LegendaryCollectionSection,
  LegendaryReveal,
} from "@/components/legendary-card";
import { PixelSticker } from "@/components/pixel-sticker";
import { WorldBackdrop } from "@/components/world-backdrop";
import {
  MAP_MAX_LEVELS,
  WorldMap3D,
  type MapLevel,
} from "@/components/world-map-3d";
import { cn } from "@/lib/cn";
import { daysUntil, formatDueDate, relativeDue } from "@/lib/due-date";
import { absencesOf, chestInputsFor, weekChestsFor } from "@/lib/chests";
import { isExcused } from "@/lib/attendance";
import { canStillEarnLegendary, fastHomeworkUntil } from "@/lib/legendaries";
import { markLegendariesSeen, readSeenLegendaries } from "@/lib/legendary-seen";
import { speakEnglish } from "@/lib/speak";
import {
  findSticker,
  isPassed,
  ownedTreasureIds,
  GROUP_GAMES_GOAL,
  levelFor,
  STICKERS,
  TASKS_PER_LEVEL,
  TREASURE_ALBUM,
} from "@/lib/stickers";
import { readStudentSession, writeStudentSession } from "@/lib/student-session";
import {
  useIsClient,
  useTeacherState,
  type LegendaryAward,
  type Lesson,
  type LessonCompletion,
  type LessonFeedback,
} from "@/lib/teacher-store";
import {
  GAME_BUTTON_LIME,
  GAME_BUTTON_PRIMARY,
  GAME_BUTTON_WHITE,
  GAME_PANEL,
} from "../_ui";
import { WorldLoader } from "../world-loader";
import { SantaHat } from "../santa-hat";
import { ChestPopup } from "./wardrobe/chest-popup";

/** Tasks older than a week drop off the map. */
const RECENT_DAYS = -7;
const GOAL_SEGMENTS = 10;

const legendaryDeadline = new Intl.DateTimeFormat("uk-UA", {
  weekday: "long",
  hour: "2-digit",
  minute: "2-digit",
});

const taskDay = (lesson: Lesson) =>
  (lesson.kind === "homework" ? lesson.dueDate : lesson.date) ??
  lesson.createdAt.slice(0, 10);

export const StudentWorld = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const {
    groups,
    students,
    lessons,
    completions,
    units,
    legendaries,
    feedback,
  } = useTeacherState();
  const isClient = useIsClient();
  const albumRef = useRef<HTMLDialogElement>(null);
  const [mapReady, setMapReady] = useState(false);

  if (!isClient) return <WorldLoader />;

  const group = groups.find((item) => item.id === groupId);
  const studentId = readStudentSession(groupId);
  const student = students.find(
    (item) => item.id === studentId && item.groupId === groupId,
  );

  if (!group || !student) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <WorldBackdrop />
        <div className={cn(GAME_PANEL, "max-w-lg p-8 text-center")}>
          <h1 className="font-display text-3xl font-bold text-ink">
            Спершу обери себе 👋
          </h1>
          {group && (
            <Link
              href={`/join/${group.inviteCode}`}
              className={cn(GAME_BUTTON_PRIMARY, "mt-6 px-8 py-4 text-xl")}
            >
              Увійти
            </Link>
          )}
        </div>
      </main>
    );
  }

  const myTries = completions.filter(
    (completion) => completion.studentId === student.id,
  );
  const myCompletions = myTries.filter(isPassed);
  const triedBefore = (lessonId: string) =>
    myTries.some((completion) => completion.lessonId === lessonId);
  const completionFor = (lessonId: string) =>
    myCompletions.find((completion) => completion.lessonId === lessonId);
  const tasks = lessons
    .filter(
      (lesson) =>
        lesson.groupId === group.id &&
        daysUntil(taskDay(lesson)) >= RECENT_DAYS,
    )
    .toSorted((a, b) => taskDay(a).localeCompare(taskDay(b)));
  const absences = absencesOf(student.id, feedback);
  const toCatchUp = lessons.filter((lesson) => {
    const absence = absences.get(lesson.id);
    return (
      lesson.groupId === group.id &&
      absence &&
      isExcused(absence) &&
      !completionFor(lesson.id)
    );
  });
  const firstOpen = tasks.findIndex((lesson) => !completionFor(lesson.id));
  const nextTask = firstOpen >= 0 ? tasks[firstOpen] : undefined;
  // Keep the next task on the map even when there are more tasks than islands.
  const windowStart = Math.max(
    0,
    Math.min(firstOpen - 2, tasks.length - MAP_MAX_LEVELS),
  );
  const mapTasks = tasks.slice(windowStart, windowStart + MAP_MAX_LEVELS);
  const levels: MapLevel[] = mapTasks.map((lesson) => ({
    id: lesson.id,
    state: completionFor(lesson.id)
      ? "done"
      : lesson.id === tasks[firstOpen]?.id
        ? "current"
        : "open",
  }));

  const groupGames = completions
    .filter((completion) => completion.groupId === group.id)
    .reduce((sum, completion) => sum + completion.results.length, 0);
  const goals =
    units[
      nextTask?.unitId ?? tasks.find((lesson) => lesson.unitId)?.unitId ?? ""
    ]?.goals ?? [];
  const { level, progress } = levelFor(myCompletions.length);
  const myLegendaries = legendaries.filter(
    (award) => award.studentId === student.id,
  );
  const lastTreasure =
    findSticker(myCompletions.at(-1)?.stickerId ?? "") ??
    STICKERS[STICKERS.length - 1];

  return (
    <main className="relative h-screen min-h-[640px] overflow-hidden">
      <WorldMap3D
        className="absolute inset-0"
        levels={levels}
        onReady={() => setMapReady(true)}
        renderMarker={(mapLevel, index) => {
          const lesson = mapTasks[index];
          return lesson ? (
            <LevelMarker
              lesson={lesson}
              state={mapLevel.state}
              completion={completionFor(lesson.id)}
              retry={triedBefore(lesson.id)}
            />
          ) : null;
        }}
      />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="pointer-events-auto flex items-start gap-3">
          <Link
            href={`/play/${group.id}/me`}
            className={cn(
              GAME_PANEL,
              "pointer-events-auto relative flex items-center gap-4 py-2.5 pr-6 pl-2.5 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5",
            )}
          >
            <SantaHat className="absolute -top-5 -left-3 w-16 -rotate-12" />
            <GroupAvatar avatar={student.avatar} size="lg" />
            <div>
              <p className="font-display text-2xl font-bold text-ink">
                {student.name}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded-[10px] border-2 border-b-4 border-brand-900 bg-brand-600 px-2.5 py-0.5 font-display text-sm font-bold text-white">
                  Рівень {level}
                </span>
                <span
                  role="img"
                  aria-label={`До рівня ${level + 1}: ${progress} з ${TASKS_PER_LEVEL} завдань`}
                  className="flex gap-1"
                >
                  {Array.from({ length: TASKS_PER_LEVEL }, (_, index) => (
                    <span
                      key={index}
                      className={cn(
                        "size-5 rounded-[5px] border-2 border-b-[3px]",
                        index < progress
                          ? "border-lime-700/60 bg-lime-300"
                          : "border-ink/15 bg-surface-muted",
                      )}
                    />
                  ))}
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-ink-brand">
                Мій профіль ›
              </p>
            </div>
          </Link>
          <MeetingLink url={group.meetingUrl} className="mt-2" />
          <LiveLessonButton groupId={group.id} studentId={student.id} />
        </div>

        <div className="pointer-events-auto flex flex-wrap items-start gap-3">
          <GroupGoal games={groupGames} />
          <NoticeBell studentId={student.id} />
          <Link
            href={`/play/${group.id}/wardrobe`}
            className={cn(GAME_BUTTON_WHITE, "h-[72px] px-4 text-lg")}
          >
            <KubikPixel mood="happy" className="size-10" />
            Персонаж
          </Link>
          <button
            type="button"
            onClick={() => albumRef.current?.showModal()}
            className={cn(GAME_BUTTON_LIME, "h-[72px] px-4 text-lg")}
          >
            <PixelSticker sticker={lastTreasure} className="size-10" />
            {TREASURE_ALBUM}
            <span className="rounded-[10px] bg-surface-card px-2 tabular-nums">
              {myCompletions.length}
            </span>
          </button>
          <Link
            href={`/join/${group.inviteCode}`}
            onClick={() => writeStudentSession(group.id, null)}
            aria-label="Вийти й обрати іншого учня"
            className={cn(GAME_BUTTON_WHITE, "size-[72px] text-ink-muted")}
          >
            <LogOut aria-hidden="true" className="size-6" strokeWidth={2.5} />
          </Link>
        </div>
      </header>

      <section
        aria-labelledby="quest-heading"
        className={cn(
          GAME_PANEL,
          "absolute bottom-5 left-5 flex w-[min(440px,calc(100%-2.5rem))] flex-col gap-3 p-5",
        )}
      >
        <h1
          id="quest-heading"
          className="font-display text-3xl font-bold text-ink"
        >
          Привіт, {student.name}!
        </h1>
        <p className="text-lg text-ink">
          {nextTask
            ? `Кубик чекає тебе на острівці «${nextTask.topic}». Пройди ігри — і дорога до замку скарбів стане довшою!`
            : tasks.length > 0
              ? "Усі завдання пройдено! 🎉 Сірі острівці з 🔒 відкриються, коли вчителька задасть нове."
              : "Поки завдань немає. Сірі острівці з 🔒 відкриються, коли вчителька задасть завдання ✨"}
        </p>
        {nextTask && (
          <Link
            href={`/play/${group.id}/lesson/${nextTask.id}`}
            className={cn(GAME_BUTTON_PRIMARY, "py-3 text-2xl")}
          >
            <Play aria-hidden="true" className="size-6 fill-current" />
            Грати: {nextTask.topic}
          </Link>
        )}
        <CatchUpNote
          groupId={group.id}
          lessons={toCatchUp}
          nextTaskId={nextTask?.id}
        />
        {goals.length > 0 && (
          <div>
            <h2 className="mb-2 font-display text-lg font-bold text-ink">
              Я навчуся
            </h2>
            <ul className="flex flex-col gap-1.5">
              {goals.map((goal) => (
                <li key={goal.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakEnglish(goal.english)}
                    aria-label={`Послухати: ${goal.english}`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border-2 border-b-4 border-sky-700/30 bg-sky-100 text-sky-700 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5"
                  >
                    <Volume2
                      aria-hidden="true"
                      className="size-5"
                      strokeWidth={2.25}
                    />
                  </button>
                  <span>
                    <span className="block font-bold text-ink">
                      {goal.english}
                    </span>
                    <span className="block text-sm text-ink-muted">
                      {goal.ukrainian}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <WorldLoader done={mapReady} />

      <TreasureAlbum
        dialogRef={albumRef}
        completions={myCompletions}
        legendaryIds={new Set(myLegendaries.map((award) => award.legendaryId))}
      />
      <LegendaryPopup
        studentId={student.id}
        awards={myLegendaries.filter(
          (award) => award.reason === "great-lesson",
        )}
        feedback={feedback}
      />
      <ChestPopup
        groupId={group.id}
        studentId={student.id}
        weeks={weekChestsFor(
          chestInputsFor(
            { completions, feedback, lessons },
            student,
            new Date(),
          ),
        )}
      />
    </main>
  );
};

type CatchUpNoteProps = {
  groupId: string;
  lessons: Lesson[];
  /** The big «Грати» button already leads there, so no second button for it. */
  nextTaskId?: string;
};

/** Lessons missed for a good reason: playing them at home still counts towards the week's chest. */
const CatchUpNote = ({ groupId, lessons, nextTaskId }: CatchUpNoteProps) => {
  const [first] = lessons;
  if (!first) return null;

  return (
    <div className="flex flex-col gap-2 rounded-[18px] bg-sky-100 p-3">
      <p className="text-base font-bold text-ink">
        Ти пропустив(ла) урок «{first.topic}». Наздожени його вдома — і бали
        підуть у скриню тижня! 💪
        {lessons.length > 1 && ` Ще пропущено: ${lessons.length - 1}.`}
      </p>
      {first.id !== nextTaskId && (
        <Link
          href={`/play/${groupId}/lesson/${first.id}`}
          className={cn(GAME_BUTTON_LIME, "py-2.5 text-lg")}
        >
          <Play aria-hidden="true" className="size-5 fill-current" />
          Наздогнати: {first.topic}
        </Link>
      )}
    </div>
  );
};

const GroupGoal = ({ games }: { games: number }) => {
  const done = Math.min(games, GROUP_GAMES_GOAL);
  const filled = Math.floor((done / GROUP_GAMES_GOAL) * GOAL_SEGMENTS);
  return (
    <div
      className={cn(
        GAME_PANEL,
        "flex h-[72px] flex-col justify-center gap-1.5 px-4",
      )}
    >
      <p className="flex items-center justify-between gap-3 font-display text-sm font-bold text-ink">
        <span>Спільна ціль 🏝️</span>
        <span className="tabular-nums">
          {done} / {GROUP_GAMES_GOAL}
        </span>
      </p>
      <span
        role="progressbar"
        aria-label="Ігор пройдено всією групою"
        aria-valuemin={0}
        aria-valuemax={GROUP_GAMES_GOAL}
        aria-valuenow={done}
        className="flex gap-1"
      >
        {Array.from({ length: GOAL_SEGMENTS }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-4 w-4 rounded-[4px] border-2",
              index < filled
                ? "border-lime-700/60 bg-lime-300"
                : "border-ink/15 bg-surface-muted",
            )}
          />
        ))}
      </span>
    </div>
  );
};

type LevelMarkerProps = {
  lesson: Lesson;
  state: MapLevel["state"];
  completion?: LessonCompletion;
  retry: boolean;
};

const LevelMarker = ({
  lesson,
  state,
  completion,
  retry,
}: LevelMarkerProps) => {
  const href = `/play/${lesson.groupId}/lesson/${lesson.id}`;
  const kind = lesson.kind === "homework" ? "Домашнє" : "Урок";
  const due =
    lesson.kind === "homework" && lesson.dueDate ? lesson.dueDate : null;

  if (state === "current") {
    return (
      <div className="flex animate-[map-float_2.4s_ease-in-out_infinite] flex-col items-center">
        <div
          className={cn(
            GAME_PANEL,
            "flex w-60 flex-col items-center gap-1 border-brand-900/40 p-4 text-center",
          )}
        >
          <p className="text-sm font-bold uppercase tracking-wide text-brand-700">
            {kind}
          </p>
          <p className="font-display text-2xl font-bold text-ink">
            {lesson.topic}
          </p>
          {due && (
            <p
              className={cn(
                "text-sm font-bold",
                daysUntil(due) < 0 ? "text-ink-danger" : "text-ink-muted",
              )}
            >
              до {formatDueDate(due)} · {relativeDue(daysUntil(due))}
            </p>
          )}
          {retry && (
            <p className="mt-1 rounded-[12px] bg-lime-100 px-3 py-1.5 text-sm font-bold text-lime-700">
              💪 Ще одна спроба — і скарб твій!
            </p>
          )}
          {lesson.kind === "homework" &&
            canStillEarnLegendary(lesson.createdAt, lesson.dueDate) && (
              <p className="mt-1 rounded-[12px] border-2 border-gold-700/40 bg-gold-100 px-3 py-1.5 text-sm font-bold text-gold-800">
                ⚡ Зроби до{" "}
                {legendaryDeadline.format(
                  fastHomeworkUntil(lesson.createdAt, lesson.dueDate),
                )}{" "}
                — і отримаєш легендарку!
              </p>
            )}
          <Link
            href={href}
            className={cn(GAME_BUTTON_PRIMARY, "mt-2 w-full py-3 text-2xl")}
          >
            <Play aria-hidden="true" className="size-6 fill-current" />
            Грати!
            <span className="sr-only">: {lesson.topic}</span>
          </Link>
        </div>
        <span
          aria-hidden="true"
          className="-mt-1 size-5 rotate-45 border-r-[3px] border-b-[3px] border-brand-900/40 bg-surface-card"
        />
      </div>
    );
  }

  if (state === "done") {
    const treasure = completion ? findSticker(completion.stickerId) : undefined;
    return (
      <Link
        href={href}
        className={cn(
          GAME_BUTTON_WHITE,
          "border-lime-700/40 bg-lime-100 py-1.5 pr-4 pl-1.5 text-base whitespace-nowrap",
        )}
      >
        <span className="flex size-8 items-center justify-center rounded-[10px] bg-lime-300">
          <Check
            aria-hidden="true"
            className="size-5 text-lime-700"
            strokeWidth={3}
          />
        </span>
        {lesson.topic}
        {treasure && <PixelSticker sticker={treasure} className="size-7" />}
        <span className="sr-only">
          : пройдено{treasure ? `, скарб ${treasure.name}` : ""}. Зіграти ще раз
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        GAME_BUTTON_WHITE,
        "py-1.5 pr-4 pl-1.5 text-base whitespace-nowrap",
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-[10px] bg-brand-100 text-brand-700">
        <Play aria-hidden="true" className="size-4 fill-current" />
      </span>
      {lesson.topic}
      <span className="text-sm font-bold text-ink-muted">
        · {kind.toLowerCase()}
      </span>
    </Link>
  );
};

type TreasureAlbumProps = {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  completions: LessonCompletion[];
  legendaryIds: Set<string>;
};

const TreasureAlbum = ({
  dialogRef,
  completions,
  legendaryIds,
}: TreasureAlbumProps) => {
  const owned = ownedTreasureIds(completions);
  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="album-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className={cn(
        GAME_PANEL,
        "m-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto p-0 text-ink backdrop:bg-ink/50",
      )}
    >
      <div className="relative flex flex-col gap-8 p-8">
        <button
          type="button"
          onClick={close}
          aria-label="Закрити скарби"
          className={cn(GAME_BUTTON_WHITE, "absolute top-6 right-6 size-12")}
        >
          <X aria-hidden="true" className="size-6" strokeWidth={2.5} />
        </button>
        <h2 id="album-title" className="font-display text-3xl font-bold">
          {TREASURE_ALBUM}
        </h2>
        <LegendaryCollectionSection
          ownedIds={legendaryIds}
          headingId="album-legendaries"
        />
        <div>
          <h3 className="font-display text-2xl font-bold">Скарби</h3>
          <p className="mt-1 text-lg text-ink-muted">
            Зібрано {owned.size} з {STICKERS.length}. Скарб — за кожен урок і
            домашнє.
          </p>
          <ul className="mt-6 grid grid-cols-4 gap-4">
            {STICKERS.map((sticker) => {
              const has = owned.has(sticker.id);
              return (
                <li
                  key={sticker.id}
                  className={cn(
                    "flex aspect-square flex-col items-center justify-center gap-2 rounded-[22px] border-[3px] border-b-8",
                    has
                      ? "border-lime-700/40 bg-lime-100"
                      : "border-ink/10 bg-surface-muted",
                  )}
                >
                  <PixelSticker
                    sticker={sticker}
                    dim={!has}
                    className="size-20"
                  />
                  {has ? (
                    <span className="text-center leading-tight">
                      <span
                        lang="en"
                        className="block font-display text-sm font-bold text-ink"
                      >
                        {sticker.en}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {sticker.name}
                      </span>
                    </span>
                  ) : (
                    <span className="font-display text-sm font-bold text-ink-muted">
                      ???
                    </span>
                  )}
                  {!has && <span className="sr-only">Ще не знайдено</span>}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </dialog>
  );
};

type LegendaryPopupProps = {
  studentId: string;
  awards: LegendaryAward[];
  feedback: LessonFeedback[];
};

/** Golden popup when the teacher's "super" lesson dropped legendaries for the whole group. Shows once. */
const LegendaryPopup = ({
  studentId,
  awards,
  feedback,
}: LegendaryPopupProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const seen = readSeenLegendaries(studentId);
  const fresh = awards.filter((award) => !seen.includes(award.id));
  const freshKey = fresh.map((award) => award.id).join(",");

  useEffect(() => {
    if (freshKey && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [freshKey]);

  if (fresh.length === 0) return null;
  const note = feedback.find(
    (item) => item.lessonId === fresh[0]?.lessonId,
  )?.text;
  const close = () => {
    markLegendariesSeen(
      studentId,
      fresh.map((award) => award.id),
    );
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="legendary-popup-title"
      onClose={() =>
        markLegendariesSeen(
          studentId,
          fresh.map((award) => award.id),
        )
      }
      className={cn(
        GAME_PANEL,
        "m-auto w-full max-w-xl p-0 text-ink backdrop:bg-ink/60",
      )}
    >
      <div className="flex flex-col items-center gap-5 p-8 text-center">
        <h2
          id="legendary-popup-title"
          className="font-display text-3xl font-bold"
        >
          Урок був супер! 🌟
        </h2>
        {note && (
          <p className="rounded-[18px] bg-brand-50 px-5 py-3 text-lg text-ink">
            💬 Вчителька: «{note}»
          </p>
        )}
        {fresh.map((award) => (
          <LegendaryReveal
            key={award.id}
            legendaryId={award.legendaryId}
            reason="Легендарку отримала вся група одразу — ви команда!"
          />
        ))}
        <button
          type="button"
          onClick={close}
          autoFocus
          className={cn(GAME_BUTTON_PRIMARY, "px-10 py-4 text-2xl")}
        >
          Ура!
        </button>
      </div>
    </dialog>
  );
};
