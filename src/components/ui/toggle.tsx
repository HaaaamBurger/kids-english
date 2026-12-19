"use client";

import { cn } from "@/lib/cn";

export type ToggleProps<Value extends string> = {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  options: [Value, string][];
  className?: string;
};

/** A small pill switch between two or three views: the chosen one is a white pill on grey. */
export const Toggle = <Value extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: ToggleProps<Value>) => (
  <div
    role="radiogroup"
    aria-label={label}
    className={cn(
      "flex shrink-0 gap-1 rounded-full bg-surface-muted p-1",
      className,
    )}
  >
    {options.map(([option, text]) => (
      <button
        key={option}
        type="button"
        role="radio"
        aria-checked={value === option}
        onClick={() => onChange(option)}
        className="rounded-full px-3 py-1 text-sm font-bold text-ink-muted focus-visible:outline-none focus-visible:shadow-focus aria-checked:bg-surface-card aria-checked:text-ink aria-checked:shadow-sm"
      >
        {text}
      </button>
    ))}
  </div>
);

/** Plain text tabs with an underline under the chosen one; lighter than the pill switch. */
export const TextTabs = <Value extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: ToggleProps<Value>) => (
  <div
    role="radiogroup"
    aria-label={label}
    className={cn("flex shrink-0 gap-3", className)}
  >
    {options.map(([option, text]) => (
      <button
        key={option}
        type="button"
        role="radio"
        aria-checked={value === option}
        onClick={() => onChange(option)}
        className="border-b-2 border-transparent py-1 text-sm font-bold text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:shadow-focus aria-checked:border-brand-600 aria-checked:text-ink"
      >
        {text}
      </button>
    ))}
  </div>
);
