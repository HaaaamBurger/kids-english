"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  Runner,
  RunnerShell,
} from "@/app/play/[groupId]/lesson/[lessonId]/lesson-runner";
import { lessonStages } from "@/lib/lesson-scenario";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";
import { LiveAnswersSwitch } from "./live-answers-switch";
import { ScenarioPresenter } from "./scenario-presenter";

/** The teacher shows the lesson on screen share and the class plays together: no treasures, nothing saved. */
export const LessonPresenter = () => {
  const { groupId, lessonId } = useParams<{
    groupId: string;
    lessonId: string;
  }>();
  const { lessons, students } = useTeacherState();
  const searchParams = useSearchParams();
  const isClient = useIsClient();
  const [attempt, setAttempt] = useState(0);
  const exit = { href: `/teacher/groups/${groupId}`, label: "До групи" };

  if (!isClient) return null;
  const found = lessons.find(
    (item) => item.id === lessonId && item.groupId === groupId,
  );
  // "?game=flashcards" opens only the word cards: the class learns the words together first.
  const lesson =
    found && searchParams.get("game") === "flashcards"
      ? { ...found, gameIds: ["flashcards" as const] }
      : found;
  // On the board every child of the group gets a pawn.
  const classPlayers = students
    .filter((student) => student.groupId === groupId)
    .map((student) => ({
      id: student.id,
      name: student.name,
      avatar: student.avatar,
    }));

  // A lesson with a scenario runs stage by stage; "?game=flashcards" still opens just the cards.
  const stages =
    found && searchParams.get("game") !== "flashcards"
      ? lessonStages(found)
      : [];
  if (found && stages.length > 0) {
    return (
      <ScenarioPresenter
        lesson={found}
        stages={stages}
        classPlayers={classPlayers}
        exit={exit}
      />
    );
  }

  return (
    <RunnerShell exit={exit}>
      {lesson ? (
        <LiveAnswersSwitch lesson={lesson} classPlayers={classPlayers}>
          <Runner
            key={`${lesson.id}-${attempt}`}
            lesson={lesson}
            classPlayers={classPlayers}
            exit={exit}
            onRestart={() => setAttempt(attempt + 1)}
          />
        </LiveAnswersSwitch>
      ) : (
        <p className="text-center font-display text-2xl font-bold text-ink">
          Урок не знайдено.
        </p>
      )}
    </RunnerShell>
  );
};
