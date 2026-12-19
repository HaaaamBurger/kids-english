"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export type LessonStep = {
  number: number;
  title: string;
  /** What the step holds so far: «12 слів», «3 гри», «необов'язково». */
  status: string;
  isDone: boolean;
};

type StepNavProps = {
  steps: LessonStep[];
  current: number;
  onPick: (step: number) => void;
};

/** The lesson form one step at a time: the steps in a row, each with what it holds already. */
export const StepNav = ({ steps, current, onPick }: StepNavProps) => (
  <nav aria-label="Кроки створення">
    <ol className="flex gap-2 rounded-[24px] border-2 border-line bg-surface-card p-2">
      {steps.map((step) => {
        const isCurrent = step.number === current;
        return (
          <li key={step.number} className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onPick(step.number)}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-[18px] px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                isCurrent ? "bg-brand-50" : "hover:bg-surface-muted",
              )}
            >
              <StepBadge
                number={step.number}
                isCurrent={isCurrent}
                isDone={step.isDone}
              />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-display font-bold text-ink">
                  {step.title}
                </span>
                <span className="truncate text-xs font-semibold text-ink-muted">
                  {step.status}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  </nav>
);

type StepBadgeProps = { number: number; isCurrent: boolean; isDone: boolean };

const StepBadge = ({ number, isCurrent, isDone }: StepBadgeProps) => (
  <span
    aria-hidden="true"
    className={cn(
      "flex size-9 shrink-0 items-center justify-center rounded-full font-display text-base font-bold",
      isCurrent
        ? "bg-brand-600 text-white"
        : isDone
          ? "bg-lime-300 text-ink"
          : "border-2 border-line-strong text-ink-muted",
    )}
  >
    {isDone && !isCurrent ? (
      <Check className="size-5" strokeWidth={3} />
    ) : (
      number
    )}
  </span>
);

type StepButtonProps = {
  steps: LessonStep[];
  current: number;
  onPick: (step: number) => void;
};

const neighbourOf = ({ steps, current }: StepButtonProps, shift: number) =>
  steps[steps.findIndex((step) => step.number === current) + shift];

export const BackStepButton = (props: StepButtonProps) => {
  const previous = neighbourOf(props, -1);
  if (!previous) return null;

  return (
    <Button
      variant="secondary"
      onClick={() => props.onPick(previous.number)}
      className="shrink-0 px-4"
    >
      <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
      Назад
    </Button>
  );
};

export const NextStepButton = (props: StepButtonProps) => {
  const next = neighbourOf(props, 1);
  if (!next) return null;

  return (
    <Button
      variant="secondary"
      onClick={() => props.onPick(next.number)}
      className="shrink-0"
    >
      Далі: {next.title}
      <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
    </Button>
  );
};
