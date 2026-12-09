import { PenLine, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Lesson } from "@/lib/teacher-store";

const ORIGINS = {
  ai: {
    label: "З ШІ",
    title: "Чернетку склав ШІ, вчителька перевірила",
    icon: Sparkles,
    tone: "bg-brand-100 text-brand-900",
  },
  teacher: {
    label: "Авторський",
    title: "Урок склала вчителька",
    icon: PenLine,
    tone: "bg-peach-100 text-peach-700",
  },
} as const;

/** Tells a lesson the teacher wrote herself from one drafted by «Скласти з ШІ». */
export const LessonOriginBadge = ({
  lesson,
  size = "sm",
}: {
  lesson: Pick<Lesson, "origin">;
  size?: "sm" | "lg";
}) => {
  const origin = ORIGINS[lesson.origin ?? "teacher"];
  const Icon = origin.icon;
  return (
    <span
      title={origin.title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-bold normal-case tracking-normal",
        size === "lg" ? "px-4 py-1.5 text-base" : "px-3 py-1 text-xs",
        origin.tone,
      )}
    >
      <Icon
        aria-hidden="true"
        className={size === "lg" ? "size-4" : "size-3.5"}
        strokeWidth={2.5}
      />
      {origin.label}
      <span className="sr-only">: {origin.title}</span>
    </span>
  );
};
