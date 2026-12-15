"use client";

import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Plus,
  StickyNote,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@/lib/cn";
import {
  deleteTeacherNote,
  saveTeacherNote,
  useTeacherNotes,
  type TeacherNote,
} from "@/lib/teacher-notes";
import type { Group, TeacherState } from "@/lib/teacher-store";
import { Panel } from "./dashboard-sections";
import { localDay, weekPlan, type WeekDay } from "./dashboard-stats";
import { GROUP_COLORS, type GroupColor } from "./group-colors";

/** Height of one hour in the grid, px. */
const HOUR_PX = 50;
/** We don't know how long a lesson is yet, so every lesson and note takes an hour. */
const EVENT_MINUTES = 60;

/** Pastel colours that tell groups apart; a group keeps its colour every week. */
const monthFormatter = new Intl.DateTimeFormat("uk-UA", {
  month: "long",
  year: "numeric",
});
const rangeFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "short",
});
const longDayFormatter = new Intl.DateTimeFormat("uk-UA", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const toDate = (iso: string) => new Date(`${iso}T00:00:00`);
const minutesOf = (time: string | undefined) => {
  if (!time) return null;
  const [hours, minutes] = time.split(":").map(Number);
  return Number.isFinite(hours) ? hours * 60 + (minutes || 0) : null;
};
const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const lessonHref = (groupId: string, ready: boolean) =>
  ready
    ? `/teacher/groups/${groupId}`
    : `/teacher/groups/${groupId}/lessons/new?kind=lesson`;

type NoteDraft = Pick<TeacherNote, "date" | "time" | "text"> & { id?: string };

type CalendarProps = { state: TeacherState; now: number };

/**
 * «Мій тиждень»: the week by the hour, like a wall calendar. Lessons come from the groups' schedule
 * in the group's colour (dashed while not prepared); the teacher's own notes sit beside them in yellow.
 * Arrows move between weeks; «Розгорнути» opens the same calendar big.
 */
export const WeekCalendar = ({ state, now }: CalendarProps) => {
  const [offset, setOffset] = useState(0);
  const [draft, setDraft] = useState<NoteDraft | null>(null);
  // Remounts the big grid each time it opens, so it scrolls to the first event while visible.
  const [bigOpenCount, setBigOpenCount] = useState(0);
  const bigRef = useRef<HTMLDialogElement>(null);
  const noteRef = useRef<HTMLDialogElement>(null);
  const notes = useTeacherNotes();
  const days = weekPlan(state, now, offset);
  const colors = new Map(
    state.groups.map((group, index) => [
      group.id,
      GROUP_COLORS[index % GROUP_COLORS.length],
    ]),
  );

  const editNote = (next: NoteDraft) => {
    setDraft(next);
    noteRef.current?.showModal();
  };

  const toolbar = (
    <Toolbar
      days={days}
      offset={offset}
      onOffset={setOffset}
      onAddNote={() =>
        editNote({
          date: days.find((day) => day.isToday)?.date ?? days[0].date,
          time: "",
          text: "",
        })
      }
    />
  );
  const grid = (height: string, key?: number) => (
    <TimeGrid
      key={key}
      days={days}
      notes={notes}
      colors={colors}
      now={now}
      height={height}
      onPickSlot={(date, time) => editNote({ date, time, text: "" })}
      onPickNote={(note) => editNote(note)}
      onNavigate={() => bigRef.current?.close()}
    />
  );

  return (
    <Panel
      title="Мій тиждень"
      hint="Ваші заняття за розкладом груп. Пунктир — урок ще не підготовлений. Натисніть на порожню клітинку, щоб додати нотатку."
      icon={CalendarDays}
      tone="bg-sky-100 text-sky-700"
      action={
        <button
          type="button"
          onClick={() => {
            bigRef.current?.showModal();
            setBigOpenCount((count) => count + 1);
          }}
          aria-label="Розгорнути календар"
          title="Розгорнути"
          className="flex size-9 items-center justify-center rounded-full bg-surface-muted text-ink transition-colors hover:bg-brand-100 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Maximize2 aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </button>
      }
    >
      {toolbar}
      {grid("h-[17rem]")}

      <dialog
        ref={bigRef}
        aria-label="Мій тиждень"
        onClick={(event) => {
          if (event.target === event.currentTarget) bigRef.current?.close();
        }}
        className="m-auto max-h-none w-[min(72rem,calc(100vw-3rem))] max-w-none overflow-hidden rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
      >
        {/* Fits the window: header and toolbar stay put, only the hours scroll. */}
        <div className="flex h-[min(52rem,calc(100dvh-3rem))] flex-col gap-4 p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-sky-100 text-sky-700">
              <CalendarDays
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.25}
              />
            </span>
            <h2 className="font-display text-2xl font-bold">Мій тиждень</h2>
            <button
              type="button"
              onClick={() => bigRef.current?.close()}
              aria-label="Закрити"
              className="ml-auto flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </button>
          </div>
          {toolbar}
          {grid("min-h-0 flex-1", bigOpenCount)}
        </div>
      </dialog>

      <NoteDialog dialogRef={noteRef} draft={draft} days={days} />
    </Panel>
  );
};

type ToolbarProps = {
  days: WeekDay[];
  offset: number;
  onOffset: (offset: number) => void;
  onAddNote: () => void;
};

const Toolbar = ({ days, offset, onOffset, onAddNote }: ToolbarProps) => {
  const first = days[0];
  const last = days.at(-1);
  const month = first
    ? monthFormatter.format(toDate(first.date)).replace(/\s*р\.$/, "")
    : "";
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <span className="text-sm font-extrabold text-ink first-letter:uppercase">
        {month}
      </span>
      <button
        type="button"
        onClick={() => onOffset(0)}
        disabled={offset === 0}
        className="rounded-full border-2 border-line px-3 py-1 text-sm font-bold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-50"
      >
        Сьогодні
      </button>
      <div className="ml-auto flex items-center gap-1 rounded-full border-2 border-line p-0.5">
        <button
          type="button"
          onClick={() => onOffset(offset - 1)}
          aria-label="Попередній тиждень"
          className="flex size-8 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
        >
          <ChevronLeft
            aria-hidden="true"
            className="size-4"
            strokeWidth={2.5}
          />
        </button>
        <span className="px-1 text-sm font-bold text-ink tabular-nums">
          {first && last
            ? `${rangeFormatter.format(toDate(first.date))} – ${rangeFormatter.format(toDate(last.date))}`
            : ""}
        </span>
        <button
          type="button"
          onClick={() => onOffset(offset + 1)}
          aria-label="Наступний тиждень"
          className="flex size-8 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
        >
          <ChevronRight
            aria-hidden="true"
            className="size-4"
            strokeWidth={2.5}
          />
        </button>
      </div>
      <button
        type="button"
        onClick={onAddNote}
        className="flex h-10 items-center gap-1.5 rounded-full bg-lime-300 px-3.5 text-sm font-bold text-ink transition-colors hover:bg-lime-400 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
        Нотатка
      </button>
    </div>
  );
};

type TimeGridProps = {
  days: WeekDay[];
  notes: TeacherNote[];
  colors: Map<string, GroupColor>;
  now: number;
  height: string;
  onPickSlot: (date: string, time: string) => void;
  onPickNote: (note: TeacherNote) => void;
  onNavigate: () => void;
};

/** Days across, hours down; lessons and notes sit at their time. Scrolls to the morning's first event. */
const TimeGrid = ({
  days,
  notes,
  colors,
  now,
  height,
  onPickSlot,
  onPickNote,
  onNavigate,
}: TimeGridProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const dates = new Set(days.map((day) => day.date));
  const weekNotes = notes.filter((note) => dates.has(note.date));
  const timed = [
    ...days.flatMap((day) =>
      day.slots.flatMap((slot) => minutesOf(slot.group.scheduleTime) ?? []),
    ),
    ...weekNotes.flatMap((note) => minutesOf(note.time) ?? []),
  ];
  const fromHour = Math.min(
    8,
    ...timed.map((minutes) => Math.floor(minutes / 60)),
  );
  const toHour = Math.max(
    22,
    ...timed.map((minutes) => Math.ceil((minutes + EVENT_MINUTES) / 60)),
  );
  const hours = Array.from(
    { length: toHour - fromHour },
    (_, index) => fromHour + index,
  );
  const nowDate = new Date(now);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const today = localDay(nowDate);
  const allDay = days.map((day) => ({
    date: day.date,
    slots: day.slots.filter(
      (slot) => minutesOf(slot.group.scheduleTime) === null,
    ),
    notes: weekNotes.filter((note) => note.date === day.date && !note.time),
  }));
  const hasAllDay = allDay.some(
    (day) => day.slots.length > 0 || day.notes.length > 0,
  );
  const firstEvent = Math.min(...timed, nowMinutes);

  useEffect(() => {
    const box = scrollRef.current;
    if (box)
      box.scrollTop = Math.max(
        0,
        ((firstEvent - 60) / 60 - fromHour) * HOUR_PX,
      );
  }, [firstEvent, fromHour]);

  const columns = "grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))]";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-2 border-line">
      <div className={cn(columns, "border-b-2 border-line bg-surface-card")}>
        <span />
        {days.map((day) => (
          <span
            key={day.date}
            className={cn(
              "flex items-center justify-center gap-1.5 border-l border-line py-2.5 text-xs font-extrabold uppercase",
              day.isToday ? "bg-brand-50 text-brand-700" : "text-ink-subtle",
            )}
          >
            {day.weekday}
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full font-display text-sm",
                day.isToday ? "bg-brand-600 text-white" : "text-ink",
              )}
            >
              {day.dayOfMonth}
            </span>
          </span>
        ))}
      </div>

      {hasAllDay && (
        <div className={cn(columns, "border-b-2 border-line")}>
          <span className="self-center pr-2 text-right text-[10px] font-bold text-ink-subtle">
            весь день
          </span>
          {allDay.map((day) => (
            <span
              key={day.date}
              className="flex flex-col gap-1 border-l border-line p-1"
            >
              {day.slots.map(({ group, ready }) => (
                <span key={group.id} className="relative h-9">
                  <LessonBlock
                    group={group}
                    ready={ready}
                    past={day.date < today}
                    color={colors.get(group.id)}
                    onNavigate={onNavigate}
                  />
                </span>
              ))}
              {day.notes.map((note) => (
                <span key={note.id} className="relative h-9">
                  <NoteBlock note={note} onPick={onPickNote} />
                </span>
              ))}
            </span>
          ))}
        </div>
      )}

      <div ref={scrollRef} className={cn("overflow-y-auto", height)}>
        <div className={cn(columns, "relative")}>
          <div>
            {hours.map((hour) => (
              <span
                key={hour}
                style={{ height: HOUR_PX }}
                className="block pr-2 text-right text-[11px] font-semibold text-ink-subtle tabular-nums"
              >
                <span className="relative -top-2">
                  {hour === fromHour ? "" : clock(hour * 60)}
                </span>
              </span>
            ))}
          </div>
          {days.map((day) => {
            const past = day.date < today;
            return (
              <div
                key={day.date}
                className={cn(
                  "relative border-l border-line",
                  day.isToday && "bg-brand-50/50",
                  past &&
                    "bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(0_0_0/0.025)_6px_12px)]",
                )}
                style={{ height: hours.length * HOUR_PX }}
              >
                {hours.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    onClick={() => onPickSlot(day.date, clock(hour * 60))}
                    aria-label={`Додати нотатку: ${longDayFormatter.format(toDate(day.date))}, ${clock(hour * 60)}`}
                    className="group/slot flex w-full items-center justify-center border-t border-line/70 text-transparent transition-colors first:border-t-0 hover:bg-surface-muted/70 hover:text-ink-subtle focus-visible:text-ink-subtle focus-visible:outline-none focus-visible:shadow-focus"
                    style={{ height: HOUR_PX }}
                  >
                    <Plus
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2.5}
                    />
                  </button>
                ))}

                {day.slots.flatMap(({ group, ready }) => {
                  const start = minutesOf(group.scheduleTime);
                  if (start === null) return [];
                  return (
                    <span
                      key={group.id}
                      className="absolute inset-x-1"
                      style={{
                        top: ((start - fromHour * 60) / 60) * HOUR_PX + 2,
                        height: (EVENT_MINUTES / 60) * HOUR_PX - 4,
                      }}
                    >
                      <LessonBlock
                        group={group}
                        ready={ready}
                        past={past}
                        color={colors.get(group.id)}
                        onNavigate={onNavigate}
                      />
                    </span>
                  );
                })}

                {weekNotes
                  .filter((note) => note.date === day.date)
                  .flatMap((note) => {
                    const start = minutesOf(note.time);
                    if (start === null) return [];
                    return (
                      <span
                        key={note.id}
                        className="absolute inset-x-1"
                        style={{
                          top: ((start - fromHour * 60) / 60) * HOUR_PX + 2,
                          height: (EVENT_MINUTES / 60) * HOUR_PX - 4,
                        }}
                      >
                        <NoteBlock note={note} onPick={onPickNote} />
                      </span>
                    );
                  })}

                {day.date === today &&
                  nowMinutes >= fromHour * 60 &&
                  nowMinutes < toHour * 60 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-brand-600"
                      style={{
                        top: ((nowMinutes - fromHour * 60) / 60) * HOUR_PX,
                      }}
                    >
                      <span className="absolute -top-1 -left-1 size-2.5 rounded-full bg-brand-600" />
                    </span>
                  )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

type LessonBlockProps = {
  group: Group;
  ready: boolean;
  past: boolean;
  color: GroupColor | undefined;
  onNavigate: () => void;
};

/** A lesson: a time strip on top, the group below; dashed while the lesson still needs preparing. */
const LessonBlock = ({
  group,
  ready,
  past,
  color,
  onNavigate,
}: LessonBlockProps) => {
  const look = color ?? GROUP_COLORS[0];
  const start = minutesOf(group.scheduleTime);
  const done = ready || past;
  return (
    <Link
      href={lessonHref(group.id, done)}
      onClick={onNavigate}
      title={
        done
          ? `${group.name}: відкрити групу`
          : `${group.name}: підготувати урок`
      }
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-lg border text-left text-[11px] leading-tight shadow-[0_1px_0_rgb(0_0_0/0.04)] transition-transform hover:-translate-y-px focus-visible:outline-none focus-visible:shadow-focus",
        look.block,
        !done && "border-2 border-dashed",
        past && "opacity-60",
      )}
    >
      {start !== null && (
        <span
          className={cn(
            "shrink-0 px-1.5 py-px text-[10px] font-bold tabular-nums",
            look.head,
          )}
        >
          {clock(start)} – {clock(start + EVENT_MINUTES)}
        </span>
      )}
      <span className="flex min-h-0 flex-1 items-start gap-1 px-1.5 py-0.5">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-extrabold text-ink">
            {group.name}
          </span>
          {!past && (
            <span
              className={cn(
                "block truncate font-semibold",
                ready ? "text-ink-muted" : "text-amber-700",
              )}
            >
              {ready ? "урок готовий" : "підготувати урок"}
            </span>
          )}
        </span>
        {!past &&
          (ready ? (
            <Check
              aria-hidden="true"
              className="size-3 shrink-0 text-lime-700"
              strokeWidth={3}
            />
          ) : (
            <Plus
              aria-hidden="true"
              className="size-3 shrink-0 text-amber-700"
              strokeWidth={3}
            />
          ))}
      </span>
    </Link>
  );
};

/** The teacher's own note: a little yellow sticky in the calendar. */
const NoteBlock = ({
  note,
  onPick,
}: {
  note: TeacherNote;
  onPick: (note: TeacherNote) => void;
}) => (
  <button
    type="button"
    onClick={() => onPick(note)}
    title="Змінити нотатку"
    className="flex h-full w-full items-start gap-1 overflow-hidden rounded-lg border border-yellow-300 bg-yellow-100 px-1.5 py-1 text-left text-[11px] leading-tight text-yellow-950 shadow-[0_1px_0_rgb(0_0_0/0.05)] transition-transform hover:-translate-y-px focus-visible:outline-none focus-visible:shadow-focus"
  >
    <StickyNote
      aria-hidden="true"
      className="mt-px size-3 shrink-0"
      strokeWidth={2.5}
    />
    <span className="min-w-0 flex-1">
      {note.time && (
        <span className="block text-[10px] font-bold tabular-nums opacity-70">
          {note.time}
        </span>
      )}
      <span className="line-clamp-2 font-bold">{note.text}</span>
    </span>
  </button>
);

type NoteDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  draft: NoteDraft | null;
  days: WeekDay[];
};

/** Add or change a note: what, which day, and at what time (or for the whole day). */
const NoteDialog = ({ dialogRef, draft, days }: NoteDialogProps) => {
  const close = () => dialogRef.current?.close();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="note-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-full max-w-md rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
    >
      {draft && (
        <form
          key={`${draft.id ?? "new"}-${draft.date}-${draft.time}`}
          method="dialog"
          onSubmit={(event) => {
            const data = new FormData(event.currentTarget);
            const text = String(data.get("text") ?? "").trim();
            const date = String(data.get("date") ?? "") || days[0].date;
            if (!text) {
              event.preventDefault();
              return;
            }
            saveTeacherNote({
              id: draft.id ?? crypto.randomUUID(),
              text,
              date,
              time: String(data.get("time") ?? ""),
            });
          }}
          className="flex flex-col gap-4 p-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-yellow-100 text-yellow-800">
              <StickyNote
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.25}
              />
            </span>
            <h2 id="note-title" className="font-display text-xl font-bold">
              {draft.id ? "Нотатка" : "Нова нотатка"}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Закрити"
              className="ml-auto flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </button>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Що треба
            <textarea
              name="text"
              required
              autoFocus
              rows={2}
              maxLength={120}
              defaultValue={draft.text}
              placeholder="Наприклад: зустріч з батьками, роздрукувати картки"
              className="resize-none rounded-2xl border-2 border-line px-3 py-2 font-semibold focus:border-brand-400 focus:outline-none"
            />
          </label>
          <div className="flex gap-3">
            <label className="flex flex-1 flex-col gap-1.5 text-sm font-bold">
              День
              <input
                type="date"
                name="date"
                required
                defaultValue={draft.date}
                className="rounded-2xl border-2 border-line px-3 py-2 font-semibold focus:border-brand-400 focus:outline-none"
              />
            </label>
            <label className="flex w-32 flex-col gap-1.5 text-sm font-bold">
              Час
              <input
                type="time"
                name="time"
                defaultValue={draft.time}
                className="rounded-2xl border-2 border-line px-3 py-2 font-semibold focus:border-brand-400 focus:outline-none"
              />
            </label>
          </div>
          <p className="-mt-2 text-xs text-ink-subtle">
            Без часу — нотатка на весь день. Бачите її тільки ви.
          </p>
          <div className="flex items-center gap-2">
            {draft.id && (
              <button
                type="button"
                onClick={() => {
                  if (draft.id) deleteTeacherNote(draft.id);
                  close();
                }}
                className="rounded-full px-3 py-2 text-sm font-bold text-ink-danger hover:bg-pink-100 focus-visible:outline-none focus-visible:shadow-focus"
              >
                Видалити
              </button>
            )}
            <button
              type="submit"
              className="ml-auto rounded-full bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus"
            >
              Зберегти
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
};
