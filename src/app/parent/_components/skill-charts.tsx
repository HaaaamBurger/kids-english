"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { SCORE_MAX } from "./parent-data";
import {
  formatMark,
  SKILLS,
  SOURCES,
  type Skill,
  type SkillMarks,
  type Source,
} from "./skill-stats";

/*
  The four skills on one chart: wide rounded bars on a 0–5 scale, each standing in a pale track
  that reaches 5, so how far a skill is from the top reads at a glance. Dashed hairlines at every
  star, the scale on the left, the number on top of each bar. Hover (or focus) a skill for a card
  with its split by source (lessons, homework, tests). Tooltip on brand-900, like the teacher's hints.
*/

const STEPS = [5, 4, 3, 2, 1, 0];

export const SkillCharts = ({
  overall,
  bySource,
}: {
  overall: SkillMarks;
  bySource: Record<Source, SkillMarks>;
}) => {
  const [active, setActive] = useState<Skill | null>(null);

  return (
    <figure className="flex flex-col">
      <div className="grid grid-cols-[1.25rem_1fr] gap-x-2">
        {/* Scale: one label per star, level with its hairline. */}
        <ol
          aria-hidden="true"
          className="relative h-48 text-right text-xs font-semibold text-ink-subtle tabular-nums"
        >
          {STEPS.map((step) => (
            <li
              key={step}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${((SCORE_MAX - step) / SCORE_MAX) * 100}%` }}
            >
              {step}
            </li>
          ))}
        </ol>

        <div className="relative h-48">
          {STEPS.map((step) => (
            <span
              key={step}
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-dashed border-line"
              style={{ top: `${((SCORE_MAX - step) / SCORE_MAX) * 100}%` }}
            />
          ))}

          <ol className="relative grid h-full grid-cols-4 gap-3">
            {SKILLS.map(([skill, label], index) => {
              const value = overall[skill];
              const isActive = active === skill;
              return (
                <li
                  key={skill}
                  tabIndex={value === undefined ? undefined : 0}
                  className="relative flex h-full justify-center rounded-2xl focus-visible:shadow-focus focus-visible:outline-none"
                  onPointerEnter={() => setActive(skill)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(skill)}
                  onBlur={() => setActive(null)}
                >
                  {/* The track to 5, and the bar inside it. */}
                  <span className="relative h-full w-4/5 max-w-16 rounded-3xl bg-brand-100">
                    {value !== undefined && (
                      <span
                        className={cn(
                          "absolute inset-x-0 bottom-0 flex justify-center rounded-3xl bg-brand-600 transition-[height,filter] duration-300",
                          isActive && "bg-brand-700",
                        )}
                        style={{ height: `${(value / SCORE_MAX) * 100}%` }}
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2.5 text-xs font-extrabold text-white tabular-nums"
                        >
                          {formatMark(value)}
                        </span>
                      </span>
                    )}
                  </span>

                  <span className="sr-only">
                    {label}:{" "}
                    {value === undefined
                      ? "ще немає оцінок"
                      : `${formatMark(value)} з ${SCORE_MAX}`}
                  </span>

                  {isActive && value !== undefined && (
                    <span
                      role="tooltip"
                      className={cn(
                        "pointer-events-none absolute z-10 flex min-w-44 flex-col gap-1 rounded-xl bg-brand-900 px-3 py-2.5 text-xs whitespace-nowrap text-white shadow-lg",
                        index < 2
                          ? "left-[calc(50%+2.25rem)]"
                          : "right-[calc(50%+2.25rem)]",
                      )}
                      style={{
                        bottom: `${Math.min((value / SCORE_MAX) * 100, 70)}%`,
                      }}
                    >
                      <span className="flex items-baseline justify-between gap-4 text-sm font-bold">
                        {label}
                        <span className="tabular-nums">
                          {formatMark(value)}/{SCORE_MAX}
                        </span>
                      </span>
                      {SOURCES.map(([source, name]) => (
                        <span
                          key={source}
                          className="flex items-center justify-between gap-4 font-semibold text-white/75"
                        >
                          <span className="flex items-center gap-1.5">
                            <span className="size-2 rounded-full bg-brand-300" />
                            {name}
                          </span>
                          <span className="font-bold text-white tabular-nums">
                            {bySource[source][skill] === undefined
                              ? "—"
                              : formatMark(bySource[source][skill]!)}
                          </span>
                        </span>
                      ))}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        <span />
        <ol
          aria-hidden="true"
          className="mt-2 grid grid-cols-4 gap-3 text-center text-xs font-semibold text-ink-subtle"
        >
          {SKILLS.map(([skill, label]) => (
            <li
              key={skill}
              className={cn(active === skill && "font-extrabold text-ink")}
            >
              {label}
            </li>
          ))}
        </ol>
      </div>

      <figcaption className="mt-3 text-xs font-semibold text-ink-subtle">
        Середня оцінка з {SCORE_MAX} за уроки, домашні й контрольні. Наведіть на
        навичку, щоб побачити, з чого вона складається.
      </figcaption>
    </figure>
  );
};
