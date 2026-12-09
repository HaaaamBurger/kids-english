import type { Book } from "@/lib/catalog/books";
import { todayIso } from "@/lib/schedule";
import type { Lesson, LessonFeedback, UnitContent } from "@/lib/teacher-store";

export type UnitStatus = "done" | "current" | "next";

type CourseStatusSource = {
  book: Book;
  lessons: Lesson[];
  unitContents: Record<string, UnitContent>;
  feedback: LessonFeedback[];
};

/**
 * Where the group is in its book. Units of the newest lesson are "now",
 * units whose topics all had a held lesson are "done", the rest are "next".
 * A lesson counts as held once its day has come or the teacher left feedback.
 */
export const courseStatus = ({ book, lessons, unitContents, feedback }: CourseStatusSource) => {
  const today = todayIso();
  const heldLessons = lessons.filter(
    (lesson) =>
      lesson.kind === "lesson" &&
      ((lesson.date ?? lesson.createdAt.slice(0, 10)) <= today ||
        feedback.some((item) => item.lessonId === lesson.id)),
  );
  const newest = lessons.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const usedUnitIds = new Set(heldLessons.map((lesson) => lesson.unitId).filter(Boolean));

  // A held lesson on "1.2 Where is it?" marks that part of the unit as covered.
  const sectionDone = (unitId: string, code: string) =>
    heldLessons.some((lesson) => lesson.unitId === unitId && lesson.topic.startsWith(`${code} `));
  // In progress: a lesson or homework on the topic exists, but no class lesson on it has taken place yet.
  const sectionPlanned = (unitId: string, code: string) =>
    lessons.some((lesson) => lesson.unitId === unitId && lesson.topic.startsWith(`${code} `));
  const progressOf = (unitId: string) => {
    const sections = unitContents[unitId]?.sections ?? [];
    const done = sections.filter((section) => sectionDone(unitId, section.code)).length;
    return { done, total: sections.length };
  };
  const statusOf = (unitId: string): UnitStatus => {
    const { done, total } = progressOf(unitId);
    if (total > 0 && done === total) return "done";
    if (newest?.unitId === unitId) return "current";
    return usedUnitIds.has(unitId) && total === 0 ? "done" : "next";
  };
  const doneCount = book.units.filter((unit) => statusOf(unit.id) === "done").length;
  const currentUnit =
    book.units.find((unit) => statusOf(unit.id) === "current") ??
    book.units.find((unit) => statusOf(unit.id) === "next");

  return { heldLessons, sectionDone, sectionPlanned, progressOf, statusOf, doneCount, currentUnit };
};
