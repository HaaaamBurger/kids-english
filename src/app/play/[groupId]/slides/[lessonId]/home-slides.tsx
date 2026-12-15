"use client";

import { useParams } from "next/navigation";
import { ScenarioPresenter } from "@/app/present/[groupId]/[lessonId]/scenario-presenter";
import { lessonStages } from "@/lib/lesson-scenario";
import { readStudentSession } from "@/lib/student-session";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";

/**
 * The lesson's slides for a child at home: the same presentation as in class, to look through again. Nothing to
 * edit, no answers from devices: the class isn't there.
 */
export const HomeSlides = () => {
  const { groupId, lessonId } = useParams<{ groupId: string; lessonId: string }>();
  const { lessons, students } = useTeacherState();
  const isClient = useIsClient();
  const exit = { href: `/play/${groupId}`, label: "До мого світу" };

  if (!isClient) return null;

  const studentId = readStudentSession(groupId);
  const isInGroup = students.some((student) => student.id === studentId && student.groupId === groupId);
  const lesson = lessons.find((item) => item.id === lessonId && item.groupId === groupId);
  const stages = lesson ? lessonStages(lesson) : [];

  if (!isInGroup || !lesson || stages.length === 0) {
    return <p className="p-10 text-center font-display text-2xl font-bold text-ink">Презентацію не знайдено.</p>;
  }

  return <ScenarioPresenter lesson={lesson} stages={stages} classPlayers={[]} exit={exit} isPreview />;
};
