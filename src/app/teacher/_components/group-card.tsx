"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { GroupAvatar } from "@/components/group-avatar";
import { Squiggle } from "@/components/squiggle";
import { bookTitle } from "@/lib/catalog/books";
import { findWorld } from "@/lib/catalog/worlds";
import { cn } from "@/lib/cn";
import { formatSchedule } from "@/lib/schedule";
import { useTeacherState, type Group, type Lesson } from "@/lib/teacher-store";

const CARD_TONES = [
  { card: "bg-brand-100", squiggle: "text-brand-200" },
  { card: "bg-lime-200", squiggle: "text-lime-300" },
  { card: "bg-pink-100", squiggle: "text-surface-card/70" },
  { card: "bg-sky-100", squiggle: "text-surface-card/70" },
  { card: "bg-mint-100", squiggle: "text-surface-card/70" },
] as const;

type GroupCardProps = { group: Group; lessons: Lesson[]; index: number };

export const GroupCard = ({ group, lessons, index }: GroupCardProps) => {
  const world = findWorld(group.worldId);
  const tone = CARD_TONES[index % CARD_TONES.length];
  const homeworkCount = lessons.filter(
    (lesson) => lesson.kind === "homework",
  ).length;
  // One submission per student per homework.
  const expectedSubmissions = homeworkCount * group.studentCount;
  const { completions, books } = useTeacherState();
  const homeworkIds = new Set(
    lessons
      .filter((lesson) => lesson.kind === "homework")
      .map((lesson) => lesson.id),
  );
  const submittedCount = completions.filter((completion) =>
    homeworkIds.has(completion.lessonId),
  ).length;

  return (
    <Link
      href={`/teacher/groups/${group.id}`}
      className={cn(
        "relative flex h-full flex-col gap-5 overflow-hidden rounded-card border-2 border-transparent p-6 transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:shadow-focus",
        tone.card,
      )}
    >
      <Squiggle
        variant={index % 2 === 0 ? "wave" : "loop"}
        className={cn("-right-8 -top-3 w-44", tone.squiggle)}
      />
      <div className="relative flex items-start justify-between gap-4">
        <GroupAvatar
          avatar={group.avatar}
          size="md"
          className="ring-4 ring-surface-card"
        />
        <span className="flex size-10 items-center justify-center rounded-full border-2 border-ink/70 text-ink">
          <ArrowUpRight
            aria-hidden="true"
            className="size-5"
            strokeWidth={2.5}
          />
        </span>
      </div>
      <div className="relative mt-auto flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <span className="rounded-full bg-surface-card px-3 py-1 text-xs font-bold text-ink">
            {group.currentLevel} → {group.targetLevel}
          </span>
          <h3 className="mt-3 font-display text-xl font-bold leading-tight text-ink">
            {group.name}
          </h3>
          <p className="mt-1 text-sm font-semibold text-ink-muted">
            {formatSchedule(group) ?? "Розклад не вказано"} · {world?.title} ·{" "}
            {bookTitle(group.bookId, group.customBookTitle, books)}
          </p>
        </div>
        <dl className="flex gap-2">
          <GroupStat label="Учнів" value={String(group.studentCount)} />
          <GroupStat label="Уроків" value={String(lessons.length)} />
          <GroupStat
            label="ДЗ здано"
            value={`${submittedCount} / ${expectedSubmissions}`}
          />
        </dl>
      </div>
    </Link>
  );
};

const GroupStat = ({ label, value }: { label: string; value: string }) => (
  <div className="flex min-w-20 flex-col rounded-2xl bg-surface-card/70 px-3 py-2">
    <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
    <dd className="font-display text-xl font-bold leading-tight text-ink tabular-nums">
      {value}
    </dd>
  </div>
);
