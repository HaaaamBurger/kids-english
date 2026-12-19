"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { cn } from "@/lib/cn";
import { todayIso, toIsoDate } from "@/lib/schedule";

const DAYS_IN_WEEK = 7;
const WEEKDAY_TITLES = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -DAYS_IN_WEEK,
  ArrowDown: DAYS_IN_WEEK,
};

const monthTitle = new Intl.DateTimeFormat("uk-UA", {
  month: "long",
  year: "numeric",
});
const fullDay = new Intl.DateTimeFormat("uk-UA", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const shortDay = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const fromIso = (iso: string) => new Date(`${iso}T12:00:00`);

const shiftDays = (iso: string, days: number) => {
  const date = fromIso(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
};

/** The month's days, Monday first, padded with nulls before the 1st. */
const monthCells = (year: number, month: number): (string | null)[] => {
  const first = new Date(year, month, 1);
  const padding = (first.getDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK;
  const days = new Date(year, month + 1, 0).getDate();
  return [
    ...Array.from({ length: padding }, () => null),
    ...Array.from({ length: days }, (_, index) =>
      toIsoDate(new Date(year, month, index + 1)),
    ),
  ];
};

type DatePickerProps = {
  id: string;
  /** "YYYY-MM-DD", or empty. */
  value: string;
  onChange: (date: string) => void;
  label: string;
  min?: string;
  /** Days to point out with a dot, e.g. the group's lesson days. */
  markedDates?: string[];
  isInvalid?: boolean;
  describedBy?: string;
};

/** A date field in the yapigo style: a chunky button that opens a month of days. */
export const DatePicker = ({
  id,
  value,
  onChange,
  label,
  min,
  markedDates = [],
  isInvalid = false,
  describedBy,
}: DatePickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [focused, setFocused] = useState(value || todayIso());
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen)
      gridRef.current
        ?.querySelector<HTMLButtonElement>(`[data-day="${focused}"]`)
        ?.focus();
  }, [isOpen, focused]);

  const open = () => {
    setFocused(value || todayIso());
    setIsOpen(true);
  };
  const close = () => {
    setIsOpen(false);
    document.getElementById(id)?.focus();
  };
  const pick = (date: string) => {
    onChange(date);
    close();
  };
  const moveFocus = (event: KeyboardEvent) => {
    if (event.key === "Escape") return close();
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    setFocused(shiftDays(focused, step));
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        data-invalid={isInvalid || undefined}
        aria-describedby={describedBy}
        aria-label={
          value ? `${label}: ${fullDay.format(fromIso(value))}` : label
        }
        className="flex h-12 w-full items-center gap-3 rounded-full border-2 border-line-control bg-surface-card px-4 font-bold text-ink transition-colors hover:border-brand-500 focus-visible:outline-none focus-visible:shadow-focus aria-expanded:border-brand-500 data-invalid:border-ink-danger"
      >
        <CalendarDays
          aria-hidden="true"
          className="size-5 shrink-0 text-brand-600"
          strokeWidth={2.25}
        />
        <span className={cn("truncate", !value && "text-ink-subtle")}>
          {value
            ? shortDay.format(fromIso(value)).replace(/\s*р\.$/, "")
            : "Обрати дату"}
        </span>
      </button>
      {isOpen && (
        <MonthPopover
          label={label}
          value={value}
          focused={focused}
          min={min}
          markedDates={markedDates}
          gridRef={gridRef}
          onFocusedChange={setFocused}
          onPick={pick}
          onKeyDown={moveFocus}
        />
      )}
    </div>
  );
};

type MonthPopoverProps = {
  label: string;
  value: string;
  focused: string;
  min?: string;
  markedDates: string[];
  gridRef: RefObject<HTMLDivElement | null>;
  onFocusedChange: (date: string) => void;
  onPick: (date: string) => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

const MonthPopover = ({
  label,
  value,
  focused,
  min,
  markedDates,
  gridRef,
  onFocusedChange,
  onPick,
  onKeyDown,
}: MonthPopoverProps) => {
  const shown = fromIso(focused);
  const year = shown.getFullYear();
  const month = shown.getMonth();
  const today = todayIso();
  const goMonth = (shift: number) =>
    onFocusedChange(toIsoDate(new Date(year, month + shift, 1)));

  return (
    <div
      role="dialog"
      aria-label={label}
      className="absolute top-full left-0 z-30 mt-2 w-80 rounded-[20px] border-[3px] border-b-[6px] border-ink/15 bg-surface-card p-3 shadow-[0_18px_40px_-12px_rgb(30_20_60/0.35)]"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <MonthArrow direction="back" onClick={() => goMonth(-1)} />
        <p
          aria-live="polite"
          className="font-display text-lg font-bold text-ink first-letter:uppercase"
        >
          {monthTitle.format(shown).replace(/\s*р\.$/, "")}
        </p>
        <MonthArrow direction="next" onClick={() => goMonth(1)} />
      </div>
      <div
        ref={gridRef}
        role="grid"
        onKeyDown={onKeyDown}
        className="grid grid-cols-7 gap-1"
      >
        {WEEKDAY_TITLES.map((title) => (
          <span
            key={title}
            role="columnheader"
            className="py-1 text-center text-xs font-bold text-ink-muted"
          >
            {title}
          </span>
        ))}
        {monthCells(year, month).map((date, index) =>
          date ? (
            <DayButton
              key={date}
              date={date}
              isSelected={date === value}
              isToday={date === today}
              isFocused={date === focused}
              isMarked={markedDates.includes(date)}
              isDisabled={Boolean(min && date < min)}
              onPick={onPick}
            />
          ) : (
            <span key={`empty-${index}`} />
          ),
        )}
      </div>
    </div>
  );
};

type DayButtonProps = {
  date: string;
  isSelected: boolean;
  isToday: boolean;
  isFocused: boolean;
  isMarked: boolean;
  isDisabled: boolean;
  onPick: (date: string) => void;
};

const DayButton = ({
  date,
  isSelected,
  isToday,
  isFocused,
  isMarked,
  isDisabled,
  onPick,
}: DayButtonProps) => (
  <button
    type="button"
    data-day={date}
    tabIndex={isFocused ? 0 : -1}
    disabled={isDisabled}
    onClick={() => onPick(date)}
    aria-pressed={isSelected}
    aria-label={`${fullDay.format(fromIso(date))}${isMarked ? ", день заняття" : ""}${isToday ? ", сьогодні" : ""}`}
    className={cn(
      "relative flex aspect-square items-center justify-center rounded-[12px] font-bold tabular-nums transition-[transform,background-color] focus-visible:outline-none focus-visible:shadow-focus active:scale-95 disabled:cursor-not-allowed disabled:text-ink-subtle/50",
      isSelected
        ? "bg-brand-600 text-white shadow-[0_3px_0_var(--color-brand-900)]"
        : "text-ink hover:bg-brand-50 disabled:hover:bg-transparent",
      isToday && !isSelected && "border-2 border-brand-500",
    )}
  >
    {fromIso(date).getDate()}
    {isMarked && (
      <span
        aria-hidden="true"
        className={cn(
          "absolute bottom-1 size-1.5 rounded-full",
          isSelected ? "bg-white" : "bg-lime-500",
        )}
      />
    )}
  </button>
);

const MonthArrow = ({
  direction,
  onClick,
}: {
  direction: "back" | "next";
  onClick: () => void;
}) => {
  const Icon = direction === "back" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={
        direction === "back" ? "Попередній місяць" : "Наступний місяць"
      }
      className="flex size-9 items-center justify-center rounded-full text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <Icon aria-hidden="true" className="size-5" strokeWidth={2.75} />
    </button>
  );
};
