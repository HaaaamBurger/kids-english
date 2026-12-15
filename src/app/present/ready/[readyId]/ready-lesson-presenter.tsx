"use client";

import { useParams, useSearchParams } from "next/navigation";
import { findReadyLesson } from "@/lib/catalog/ready-lessons";
import { lessonStages } from "@/lib/lesson-scenario";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";
import { ScenarioPresenter } from "../../[groupId]/[lessonId]/scenario-presenter";

const LIBRARY_EXIT = { href: "/library", label: "До бібліотеки" };

/**
 * A ready lesson shown to the class straight from the library, without copying it into a group first.
 * "?group=<id>" gives the children of that group their pawns in the games.
 */
export const ReadyLessonPresenter = () => {
  const { readyId } = useParams<{ readyId: string }>();
  const groupId = useSearchParams().get("group") ?? "";
  const { students } = useTeacherState();
  const isClient = useIsClient();

  if (!isClient) return null;
  const lesson = findReadyLesson(readyId)?.build(groupId);
  if (!lesson) {
    return <p className="p-10 text-center font-display text-2xl font-bold text-ink">Урок не знайдено.</p>;
  }

  const classPlayers = students
    .filter((student) => student.groupId === groupId)
    .map((student) => ({ id: student.id, name: student.name, avatar: student.avatar }));

  return (
    <ScenarioPresenter
      lesson={lesson}
      stages={lessonStages(lesson)}
      classPlayers={classPlayers}
      exit={LIBRARY_EXIT}
      isPreview
    />
  );
};
