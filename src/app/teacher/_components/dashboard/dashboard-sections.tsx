"use client";

import {
  ArrowDownUp,
  BookOpen,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  Check,
  HeartHandshake,
  Inbox,
  Info,
  NotebookPen,
  Plus,
  Sparkles,
  Trophy,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { Select } from "@/components/ui/field";
import { GROUP_COLORS, type GroupColor } from "./group-colors";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/plural";
import {
  finishTeacherTask,
  saveTeacherTask,
  useTeacherTasks,
  type TaskPriority,
  type TeacherTask,
} from "@/lib/teacher-tasks";
import { formatSchedule } from "@/lib/schedule";
import type { Group } from "@/lib/teacher-store";
import {
  localDay,
  QUIET_DAYS,
  type GroupRow,
  type StudentScore,
  type Todo,
} from "./dashboard-stats";

/** Card shell shared by the dashboard blocks. */
export const Panel = ({
  title,
  icon: Icon,
  tone,
  action,
  children,
  className,
  id,
  hint,
}: {
  title: string;
  icon: LucideIcon;
  tone: string;
  /** A grey «i» next to the title that explains the block on hover or focus. */
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) => (
  <section
    id={id}
    aria-label={title}
    className={cn(
      "flex flex-col rounded-[2rem] border-2 border-white bg-white/75 p-6 shadow-[0_10px_30px_-20px_rgb(91_33_182/0.45)] backdrop-blur-xl",
      className,
    )}
  >
    <div className="mb-4 flex items-center gap-3">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
      </span>
      <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      {hint && <HintIcon text={hint} />}
      {action && (
        <div className="ml-auto flex items-center gap-2">{action}</div>
      )}
    </div>
    {children}
  </section>
);

/** A small grey «i»; its tooltip shows on hover and on keyboard focus. */
export const HintIcon = ({ text }: { text: string }) => {
  const id = useId();
  return (
    <span className="group/hint relative -ml-1.5 flex">
      <button
        type="button"
        aria-label="Що це?"
        aria-describedby={id}
        className="flex size-6 items-center justify-center rounded-full text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
      >
        <Info aria-hidden="true" className="size-4" strokeWidth={2.25} />
      </button>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none invisible absolute top-full left-1/2 z-40 mt-2 w-64 -translate-x-1/2 rounded-xl bg-brand-900 px-3 py-2 text-xs leading-snug font-semibold text-white opacity-0 shadow-lg transition-opacity group-focus-within/hint:visible group-focus-within/hint:opacity-100 group-hover/hint:visible group-hover/hint:opacity-100"
      >
        {text}
      </span>
    </span>
  );
};

export { MishelkaCard } from "./mishelka-card";

const TODO_LOOK: Record<
  Todo["kind"],
  { icon: LucideIcon; tone: string; label: string }
> = {
  inbox: { icon: Inbox, tone: "bg-sky-100 text-sky-700", label: "Вхідні" },
  deadline: {
    icon: CalendarClock,
    tone: "bg-pink-100 text-pink-700",
    label: "Дедлайн домашнього",
  },
  lesson: {
    icon: Sparkles,
    tone: "bg-brand-100 text-brand-700",
    label: "Підготувати урок",
  },
};

const TODOS_SHOWN = 5;

/** Priority colours: a stripe on the task card and a dot in the picker. */
const PRIORITY_LOOK: Record<
  TaskPriority,
  { label: string; stripe: string; dot: string; rank: number }
> = {
  urgent: {
    label: "Терміново",
    stripe: "border-l-pink-500",
    dot: "bg-pink-500",
    rank: 0,
  },
  important: {
    label: "Важливо",
    stripe: "border-l-amber-400",
    dot: "bg-amber-400",
    rank: 1,
  },
  normal: {
    label: "Звичайна",
    stripe: "border-l-line-strong",
    dot: "bg-line-strong",
    rank: 2,
  },
};
const PRIORITIES: TaskPriority[] = ["urgent", "important", "normal"];

const dueFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "short",
});

/** «до 10 груд.», or a warning when the day has come or passed. */
const dueChip = (dueDate: string, today: string) => {
  if (dueDate < today)
    return { text: "прострочено", tone: "bg-pink-100 text-pink-800" };
  if (dueDate === today)
    return { text: "сьогодні", tone: "bg-amber-100 text-amber-800" };
  return {
    text: `до ${dueFormatter.format(new Date(`${dueDate}T00:00:00`))}`,
    tone: "bg-surface-muted text-ink-muted",
  };
};

const byPriorityAndDate = (a: TeacherTask, b: TeacherTask) =>
  PRIORITY_LOOK[a.priority ?? "normal"].rank -
    PRIORITY_LOOK[b.priority ?? "normal"].rank ||
  (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");

const TODO_CARD =
  "flex items-center gap-3 rounded-2xl border-2 border-line bg-surface-card px-3 py-2.5";

/** «Треба зробити»: what the app found for the teacher, then her own tasks, each as a little card. */
export const TodoCard = ({
  todos,
  groups,
}: {
  todos: Todo[];
  groups: Group[];
}) => {
  const [showAll, setShowAll] = useState(false);
  const [draft, setDraft] = useState<TeacherTask | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const ownTasks = useTeacherTasks().toSorted(byPriorityAndDate);
  const today = localDay(new Date());
  const total = todos.length + ownTasks.length;
  const shown = showAll ? todos : todos.slice(0, TODOS_SHOWN);
  const groupById = new Map(groups.map((group) => [group.id, group]));

  const openTask = (task: TeacherTask) => {
    setDraft(task);
    dialogRef.current?.showModal();
  };

  return (
    <Panel
      id="todo"
      title="Треба зробити"
      icon={NotebookPen}
      tone="bg-lime-200 text-lime-700"
      hint="Що знайшов кабінет: нові відповіді, дедлайни, уроки без плану. Нижче — ваші власні справи, можна прив’язати до групи; поставте галочку, коли зробите."
      action={
        total > 0 && (
          <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-sm font-bold text-brand-700 tabular-nums">
            {total}
          </span>
        )
      }
    >
      <div className="flex flex-col gap-2 rounded-3xl border-2 border-brand-100 bg-brand-50 p-2">
        {total === 0 && (
          <p className="py-4 text-center text-sm font-semibold text-ink-muted">
            Усе зроблено 🎉
          </p>
        )}
        {shown.map((todo) => {
          const { icon: Icon, tone, label } = TODO_LOOK[todo.kind];
          return (
            <Link
              key={todo.id}
              href={todo.href}
              className={cn(
                TODO_CARD,
                "group transition-colors hover:border-brand-300 focus-visible:outline-none focus-visible:shadow-focus",
              )}
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl",
                  tone,
                )}
              >
                <Icon
                  aria-hidden="true"
                  className="size-4.5"
                  strokeWidth={2.25}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-ink">
                  {todo.text}
                </span>
                <span className="block text-xs font-semibold text-ink-subtle">
                  {label}
                </span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          );
        })}
        {todos.length > TODOS_SHOWN && (
          <button
            type="button"
            onClick={() => setShowAll((value) => !value)}
            className="self-start rounded-full px-2 py-1 text-sm font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            {showAll ? "Згорнути" : `Ще ${todos.length - TODOS_SHOWN}`}
          </button>
        )}
        {ownTasks.map((task) => {
          const group = task.groupId ? groupById.get(task.groupId) : undefined;
          return (
            <div
              key={task.id}
              className={cn(
                TODO_CARD,
                "border-l-[6px]",
                PRIORITY_LOOK[task.priority ?? "normal"].stripe,
              )}
            >
              <button
                type="button"
                onClick={() => finishTeacherTask(task.id)}
                aria-label={`Готово: ${task.text}`}
                title="Готово"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-line-strong text-transparent transition-colors hover:border-lime-500 hover:bg-lime-100 hover:text-lime-700 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <Check
                  aria-hidden="true"
                  className="size-4.5"
                  strokeWidth={3}
                />
              </button>
              <button
                type="button"
                onClick={() => openTask(task)}
                title="Змінити справу"
                className="min-w-0 flex-1 rounded-lg text-left focus-visible:outline-none focus-visible:shadow-focus"
              >
                <span className="block text-sm font-bold break-words text-ink">
                  {task.text}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink-subtle">
                  {task.dueDate && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-px font-bold",
                        dueChip(task.dueDate, today).tone,
                      )}
                    >
                      {dueChip(task.dueDate, today).text}
                    </span>
                  )}
                  {task.priority && task.priority !== "normal" && (
                    <span className="sr-only">
                      {PRIORITY_LOOK[task.priority].label}
                    </span>
                  )}
                  {group ? (
                    <>
                      <GroupAvatar
                        avatar={group.avatar}
                        size="sm"
                        className="size-4 rounded-md [&>*]:size-3.5 [&>*]:text-[10px]"
                      />
                      {group.name}
                    </>
                  ) : (
                    "Моя справа"
                  )}
                </span>
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => openTask({ id: "", text: "" })}
          className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-brand-200 py-2.5 text-sm font-bold text-brand-700 transition-colors hover:border-brand-400 hover:text-brand-700 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Додати справу
        </button>
      </div>
      <TaskDialog dialogRef={dialogRef} draft={draft} groups={groups} />
    </Panel>
  );
};

const WEEKDAY_LETTERS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
const monthTitle = new Intl.DateTimeFormat("uk-UA", {
  month: "long",
  year: "numeric",
});

const addDays = (iso: string, days: number) => {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return localDay(date);
};

/** «Сьогодні», «Завтра» or a day picked in a small month calendar; posts as `due`. */
const DeadlinePicker = ({ initial }: { initial: string }) => {
  const today = localDay(new Date());
  const tomorrow = addDays(today, 1);
  const [value, setValue] = useState(initial);
  const [pickerOpen, setPickerOpen] = useState(
    initial !== "" && initial !== today && initial !== tomorrow,
  );
  const [month, setMonth] = useState(() => {
    const base = new Date(`${initial || today}T00:00:00`);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const custom = value !== "" && value !== today && value !== tomorrow;

  const choices: { label: string; active: boolean; pick: () => void }[] = [
    {
      label: "Без дедлайну",
      active: value === "" && !pickerOpen,
      pick: () => {
        setValue("");
        setPickerOpen(false);
      },
    },
    {
      label: "Сьогодні",
      active: value === today,
      pick: () => {
        setValue(today);
        setPickerOpen(false);
      },
    },
    {
      label: "Завтра",
      active: value === tomorrow,
      pick: () => {
        setValue(tomorrow);
        setPickerOpen(false);
      },
    },
    {
      label: custom
        ? dueFormatter.format(new Date(`${value}T00:00:00`))
        : "Інша дата",
      active: custom || pickerOpen,
      pick: () => setPickerOpen((open) => !open),
    },
  ];

  const firstWeekday = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) =>
      localDay(new Date(month.getFullYear(), month.getMonth(), index + 1)),
    ),
  ];
  const shiftMonth = (by: number) =>
    setMonth(
      (current) => new Date(current.getFullYear(), current.getMonth() + by, 1),
    );

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-bold">
        Дедлайн{" "}
        <span className="font-semibold text-ink-subtle">(необов’язково)</span>
      </legend>
      <input type="hidden" name="due" value={value} />
      <div className="flex flex-wrap gap-1.5">
        {choices.map((choice, index) => (
          <button
            key={choice.label}
            type="button"
            aria-pressed={choice.active}
            aria-expanded={index === 3 ? pickerOpen : undefined}
            onClick={choice.pick}
            className="flex items-center gap-1.5 rounded-full border-2 border-line px-3 py-1.5 text-xs font-bold text-ink-muted transition-colors hover:border-brand-300 focus-visible:outline-none focus-visible:shadow-focus aria-pressed:border-brand-500 aria-pressed:bg-brand-50 aria-pressed:text-ink"
          >
            {index === 3 && (
              <CalendarDays
                aria-hidden="true"
                className="size-3.5"
                strokeWidth={2.5}
              />
            )}
            {choice.label}
          </button>
        ))}
      </div>
      {pickerOpen && (
        <div className="rounded-2xl border-2 border-line p-3">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Попередній місяць"
              className="flex size-7 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
            >
              <ChevronLeft
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.5}
              />
            </button>
            <span className="text-sm font-bold text-ink first-letter:uppercase">
              {monthTitle.format(month).replace(/\s*р\.$/, "")}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Наступний місяць"
              className="flex size-7 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
            >
              <ChevronRight
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.5}
              />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {WEEKDAY_LETTERS.map((letter) => (
              <span
                key={letter}
                className="py-1 text-[11px] font-bold text-ink-subtle"
              >
                {letter}
              </span>
            ))}
            {cells.map((day, index) =>
              day === null ? (
                <span key={`blank-${index}`} />
              ) : (
                <button
                  key={day}
                  type="button"
                  disabled={day < today}
                  aria-pressed={day === value}
                  onClick={() => setValue(day)}
                  className={cn(
                    "mx-auto flex size-8 items-center justify-center rounded-full text-sm font-bold text-ink tabular-nums transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus disabled:text-ink-subtle/50 disabled:hover:bg-transparent aria-pressed:bg-brand-600 aria-pressed:text-white",
                    day === today && "ring-2 ring-brand-300",
                  )}
                >
                  {Number(day.slice(8))}
                </button>
              ),
            )}
          </div>
        </div>
      )}
    </fieldset>
  );
};

type TaskDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  draft: TeacherTask | null;
  groups: Group[];
};

/** Add or change the teacher's own task: what, and for which group if any. */
const TaskDialog = ({ dialogRef, draft, groups }: TaskDialogProps) => {
  const close = () => dialogRef.current?.close();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="task-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-full max-w-md rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
    >
      {draft && (
        <form
          key={draft.id || "new"}
          method="dialog"
          onSubmit={(event) => {
            const data = new FormData(event.currentTarget);
            const text = String(data.get("text") ?? "").trim();
            if (!text) {
              event.preventDefault();
              return;
            }
            const groupId = String(data.get("group") ?? "");
            const dueDate = String(data.get("due") ?? "");
            const priority =
              PRIORITIES.find((item) => item === data.get("priority")) ??
              "normal";
            saveTeacherTask({
              id: draft.id || crypto.randomUUID(),
              text,
              priority,
              ...(groupId ? { groupId } : {}),
              ...(dueDate ? { dueDate } : {}),
            });
          }}
          className="flex flex-col gap-4 p-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-lime-200 text-lime-700">
              <NotebookPen
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.25}
              />
            </span>
            <h2 id="task-title" className="font-display text-xl font-bold">
              {draft.id ? "Справа" : "Нова справа"}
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
            Що треба зробити
            <textarea
              name="text"
              required
              autoFocus
              rows={2}
              maxLength={120}
              defaultValue={draft.text}
              placeholder="Наприклад: роздрукувати картки, написати батькам"
              className="resize-none rounded-2xl border-2 border-line px-3 py-2 font-semibold focus:border-brand-400 focus:outline-none"
            />
          </label>
          <div>
            <fieldset className="flex flex-col">
              <legend className="mb-1.5 text-sm font-bold">Пріоритет</legend>
              <div className="flex gap-1.5">
                {PRIORITIES.map((item) => (
                  <label
                    key={item}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-line px-2.5 py-1.5 text-xs font-bold text-ink-muted transition-colors hover:border-brand-300 has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:text-ink has-focus-visible:shadow-focus"
                  >
                    <input
                      type="radio"
                      name="priority"
                      value={item}
                      defaultChecked={(draft.priority ?? "normal") === item}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2.5 rounded-full",
                        PRIORITY_LOOK[item].dot,
                      )}
                    />
                    {PRIORITY_LOOK[item].label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <DeadlinePicker initial={draft.dueDate ?? ""} />
          {groups.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-bold">
                Для якої групи{" "}
                <span className="font-semibold text-ink-subtle">
                  (необов’язково)
                </span>
              </legend>
              <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                {[
                  { id: "", name: "Без групи", avatar: undefined },
                  ...groups,
                ].map((group) => (
                  <label
                    key={group.id || "none"}
                    className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-line py-1 pr-3 pl-1 text-sm font-bold text-ink-muted transition-colors hover:border-brand-300 has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:text-ink has-focus-visible:shadow-focus"
                  >
                    <input
                      type="radio"
                      name="group"
                      value={group.id}
                      defaultChecked={(draft.groupId ?? "") === group.id}
                      className="sr-only"
                    />
                    {group.id ? (
                      <GroupAvatar
                        avatar={group.avatar}
                        size="sm"
                        className="size-7 rounded-full [&>*]:size-6 [&>*]:text-base"
                      />
                    ) : (
                      <span className="flex size-7 items-center justify-center rounded-full bg-surface-muted">
                        <X
                          aria-hidden="true"
                          className="size-3.5"
                          strokeWidth={2.5}
                        />
                      </span>
                    )}
                    {group.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <p className="-mt-1 text-xs text-ink-subtle">
            Бачите тільки ви. Коли зробите — поставте галочку.
          </p>
          <div className="flex items-center gap-2">
            {draft.id && (
              <button
                type="button"
                onClick={() => {
                  finishTeacherTask(draft.id);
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

type SortKey = "name" | "progress" | "active" | "homework";

const activeShare = (row: GroupRow) =>
  row.students > 0 ? row.activeThisWeek / row.students : 0;

const SORTERS: Record<SortKey, (a: GroupRow, b: GroupRow) => number> = {
  name: (a, b) => a.group.name.localeCompare(b.group.name, "uk"),
  progress: (a, b) => b.percent - a.percent,
  active: (a, b) => activeShare(a) - activeShare(b),
  homework: (a, b) => (a.homeworkShare ?? 101) - (b.homeworkShare ?? 101),
};

const SORT_OPTIONS: [SortKey, string][] = [
  ["name", "за назвою"],
  ["active", "де менше грали"],
  ["homework", "де менше ДЗ"],
  ["progress", "далі по книзі"],
];

/** «Як справи в групах»: one coloured banner per group, in the same colours as the calendar. */
export const GroupsTable = ({
  rows,
  search,
}: {
  rows: GroupRow[];
  search: ReactNode;
}) => {
  const [onlyToday, setOnlyToday] = useState(false);
  const [bookFilter, setBookFilter] = useState("all");
  const [sort, setSort] = useState<SortKey>("name");
  const books = [
    ...new Map(rows.map((row) => [row.group.bookId, row.book])).entries(),
  ];
  const shown = rows
    .filter(
      (row) =>
        (!onlyToday || row.today) &&
        (bookFilter === "all" || row.group.bookId === bookFilter),
    )
    .toSorted(
      (a, b) => Number(b.today) - Number(a.today) || SORTERS[sort](a, b),
    );

  return (
    <Panel
      title="Як справи в групах"
      hint="Кожна група: де ви по книзі, скільки дітей грали за останні 7 днів і яку частку домашніх здали. Зелене — усе добре, помаранчеве — варто глянути."
      icon={BookOpen}
      tone="bg-brand-100 text-brand-700"
      action={search}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Які групи"
          className="flex gap-1 rounded-full bg-surface-muted p-1"
        >
          {[
            { value: false, label: "Усі" },
            { value: true, label: "Сьогодні" },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              role="radio"
              aria-checked={onlyToday === option.value}
              onClick={() => setOnlyToday(option.value)}
              className="rounded-full px-4 py-1.5 text-sm font-bold text-ink-muted transition-colors focus-visible:outline-none focus-visible:shadow-focus aria-checked:bg-surface-card aria-checked:text-ink aria-checked:shadow-sm"
            >
              {option.label}
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-1 text-sm font-bold text-ink-muted">
          <ArrowDownUp
            aria-hidden="true"
            className="size-4 shrink-0"
            strokeWidth={2.5}
          />
          <span className="sr-only">Сортування</span>
          <Select
            value={sort}
            onChange={(event) =>
              setSort(
                SORT_OPTIONS.find(
                  ([value]) => value === event.target.value,
                )?.[0] ?? "name",
              )
            }
            className="w-auto border-0 bg-transparent py-1 pr-7 pl-0.5 text-sm font-bold text-ink-muted hover:text-ink focus:bg-transparent [&+svg]:right-1.5 [&+svg]:size-4"
          >
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </label>
        {books.length > 1 && (
          <label className="flex items-center gap-2 text-sm font-bold text-ink-muted">
            <span className="sr-only">Книга</span>
            <Select
              value={bookFilter}
              onChange={(event) => setBookFilter(event.target.value)}
              className={SMALL_SELECT}
            >
              <option value="all">Усі книги</option>
              {books.map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </Select>
          </label>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="py-8 text-center font-semibold text-ink-muted">
          Сьогодні занять немає.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((row) => (
            <GroupBanner
              key={row.group.id}
              row={row}
              color={
                GROUP_COLORS[rows.indexOf(row) % GROUP_COLORS.length] ??
                GROUP_COLORS[0]
              }
            />
          ))}
        </ul>
      )}
    </Panel>
  );
};

type StatProps = { value: string; label: string; good: boolean | null };

/** One number with a word under it, on a white bubble; amber when it needs a look. */
const BannerStat = ({ value, label, good }: StatProps) => (
  <span className="flex min-w-[5.5rem] flex-col items-center rounded-2xl bg-white/80 px-3 py-2 text-center">
    <span
      className={cn(
        "font-display text-lg leading-tight font-bold tabular-nums",
        good === null
          ? "text-ink-subtle"
          : good
            ? "text-lime-700"
            : "text-amber-700",
      )}
    >
      {value}
    </span>
    <span className="text-[11px] leading-tight font-semibold text-ink-muted">
      {label}
    </span>
  </span>
);

/** A group as a soft coloured banner: who, where in the book, and how the children are doing. */
const GroupBanner = ({ row, color }: { row: GroupRow; color: GroupColor }) => {
  const { group } = row;
  const share = activeShare(row);
  const schedule = formatSchedule(group);
  return (
    <li>
      <Link
        href={`/teacher/groups/${group.id}`}
        className={cn(
          "group flex items-center gap-4 rounded-3xl border-2 p-4 transition-colors focus-visible:outline-none focus-visible:shadow-focus",
          color.banner,
        )}
      >
        <GroupAvatar
          avatar={group.avatar}
          size="md"
          className="shrink-0 bg-white"
        />

        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate font-display text-lg font-bold text-ink">
              {group.name}
            </span>
            {row.today && (
              <span className="shrink-0 rounded-full bg-lime-300 px-2 py-0.5 text-[11px] font-extrabold text-ink">
                сьогодні
              </span>
            )}
          </span>
          <span className="truncate text-xs font-semibold text-ink-muted">
            {schedule ?? "без розкладу"} · {row.book}
            {row.unit ? ` · ${row.unit}` : ""}
          </span>
          <span className="flex items-center gap-2">
            <span
              role="progressbar"
              aria-label={`Пройдено ${row.done} з ${row.total} юнітів`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={row.percent}
              className="block h-2 max-w-60 flex-1 overflow-hidden rounded-full bg-white"
            >
              <span
                className={cn("block h-full rounded-full", color.bar)}
                style={{ width: `${Math.max(row.percent, 3)}%` }}
              />
            </span>
            <span className="shrink-0 text-xs font-bold text-ink-muted tabular-nums">
              {row.done} з {row.total}{" "}
              {plural(row.total, "юніта", "юнітів", "юнітів")}
            </span>
          </span>
        </span>

        <span className="flex shrink-0 gap-2">
          <BannerStat
            value={
              row.students === 0
                ? "—"
                : `${row.activeThisWeek} з ${row.students}`
            }
            label={row.students === 0 ? "ще немає дітей" : "грали за тиждень"}
            good={row.students === 0 ? null : share >= 0.5}
          />
          <BannerStat
            value={row.homeworkShare === null ? "—" : `${row.homeworkShare}%`}
            label={row.homeworkShare === null ? "ДЗ не задавали" : "ДЗ здали"}
            good={row.homeworkShare === null ? null : row.homeworkShare >= 50}
          />
        </span>

        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-ink-subtle transition-colors group-hover:text-ink">
          <ChevronRight
            aria-hidden="true"
            className="size-5 transition-transform group-hover:translate-x-0.5"
          />
        </span>
      </Link>
    </li>
  );
};

type LeaderRowData = {
  key: string;
  name: string;
  detail: string;
  avatar?: StudentScore["student"]["avatar"];
  points: number;
  streak: number;
  href?: string;
  /** What the number counts: points for children, the share who played for groups. */
  unit?: string;
};

const toLeaderRow = (score: StudentScore): LeaderRowData => ({
  key: score.student.id,
  name: score.student.name,
  detail: `${score.group.name} · ${score.games} ${plural(score.games, "гра", "гри", "ігор")}`,
  avatar: score.student.avatar,
  points: score.points,
  streak: score.streak,
  href: `/teacher/groups/${score.group.id}/students/${score.student.id}`,
});

/** Shown only while nobody has played yet, so the teacher sees what the top will look like. */
const DEMO_ROWS: LeaderRowData[] = [
  ["Софійка", "fox", 140, 6],
  ["Марко", "block-robo", 120, 4],
  ["Даринка", "panda", 95, 3],
  ["Остап", "lion", 70, 0],
  ["Ліза", "koala", 55, 2],
].map(([name, avatarId, points, streak]) => ({
  key: `demo-${name}`,
  name: String(name),
  detail: "Група «Приклад»",
  avatar: { kind: "preset", id: String(avatarId) },
  points: Number(points),
  streak: Number(streak),
}));

/** Gold, silver and bronze circles for the first three places. */
const PLACE_BADGES = [
  "bg-amber-300 text-amber-900 ring-amber-400",
  "bg-slate-200 text-slate-700 ring-slate-300",
  "bg-orange-300 text-orange-900 ring-orange-400",
];

const LeaderRow = ({ row, place }: { row: LeaderRowData; place: number }) => {
  const body = (
    <>
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold tabular-nums",
          PLACE_BADGES[place - 1]
            ? cn("ring-2", PLACE_BADGES[place - 1])
            : "text-ink-muted",
        )}
      >
        {place}
      </span>
      <GroupAvatar
        avatar={row.avatar}
        size="sm"
        className="size-10 shrink-0 rounded-full"
      />
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "flex items-center gap-1 truncate font-bold",
            place === 1 ? "text-brand-700" : "text-ink",
          )}
        >
          <span className="truncate">{row.name}</span>
          {place === 1 && <span aria-label="перше місце">👑</span>}
        </span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
          {row.streak > 1 && (
            <span className="flex shrink-0 items-center gap-0.5 font-bold text-orange-600 tabular-nums">
              <Flame
                aria-hidden="true"
                className="size-3.5"
                strokeWidth={2.5}
              />
              {row.streak}
              <span className="sr-only"> днів поспіль</span>
            </span>
          )}
          <span className="truncate">{row.detail}</span>
        </span>
      </span>
      <span className="w-14 text-right font-display text-lg font-bold text-ink tabular-nums">
        {row.points}
        <span className="ml-0.5 font-sans text-xs text-ink-muted">
          {row.unit ?? "б"}
        </span>
      </span>
    </>
  );
  const look = cn(
    "flex items-center gap-3 rounded-2xl px-3 py-2",
    place === 1 && "bg-brand-50 ring-1 ring-brand-100",
  );
  return row.href ? (
    <Link
      href={row.href}
      className={cn(
        look,
        "transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={look}>{body}</div>
  );
};

const RATING_SHOWN = 5;

/** The shared dropdown, made compact for card toolbars. */
const SMALL_SELECT =
  "w-full rounded-full border-line bg-surface-card py-1 pr-9 pl-3 text-sm font-bold [&+svg]:right-3 [&+svg]:size-4";

type ToggleProps<Value extends string> = {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  options: [Value, string][];
  className?: string;
};

/** A small pill switch between two or three views. */
const Toggle = <Value extends string>({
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
const TextTabs = <Value extends string>({
  label,
  value,
  onChange,
  options,
}: ToggleProps<Value>) => (
  <div role="radiogroup" aria-label={label} className="flex shrink-0 gap-3">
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

/** Groups ranked by the share of their children who played this week, so small groups can win too. */
const GroupLeague = ({ rows }: { rows: GroupRow[] }) => {
  const ranked = rows
    .filter((row) => row.students > 0)
    .toSorted((a, b) => activeShare(b) - activeShare(a));
  if (ranked.length === 0) {
    return (
      <p className="py-8 text-center font-semibold text-ink-muted">
        Коли діти приєднаються, тут буде змагання груп.
      </p>
    );
  }
  return (
    <>
      <ol className="flex flex-col gap-1">
        {ranked.map((row, index) => (
          <li key={row.group.id}>
            <LeaderRow
              place={index + 1}
              row={{
                key: row.group.id,
                name: row.group.name,
                detail: `грали ${row.activeThisWeek} з ${row.students}`,
                avatar: row.group.avatar,
                points: Math.round(activeShare(row) * 100),
                streak: 0,
                unit: "%",
                href: `/teacher/groups/${row.group.id}`,
              }}
            />
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-ink-subtle">
        Яка частина групи грала цього тижня.
      </p>
    </>
  );
};

type RatingCardProps = {
  weekScores: StudentScore[];
  monthScores: StudentScore[];
  groups: GroupRow[];
};

/** «Рейтинг учнів»: points for effort (games, homework, practice), across all groups or one. */
export const RatingCard = ({
  weekScores,
  monthScores,
  groups,
}: RatingCardProps) => {
  const [view, setView] = useState<"students" | "groups">("students");
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [groupId, setGroupId] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const ranked = (period === "week" ? weekScores : monthScores)
    .filter(
      (score) =>
        score.points > 0 && (groupId === "all" || score.group.id === groupId),
    )
    .toSorted((a, b) => b.points - a.points || b.streak - a.streak);
  const shown = showAll ? ranked : ranked.slice(0, RATING_SHOWN);

  return (
    <Panel
      title="Хто в топі"
      icon={Trophy}
      tone="bg-amber-100 text-amber-700"
      hint="Бали за старання, а не за правильні відповіді: урок чи домашнє — 10, своя практика слів — 5. «Групи» — яка частина групи грала цього тижня."
    >
      <Toggle
        label="Кого показати"
        value={view}
        onChange={setView}
        options={[
          ["students", "Учні"],
          ["groups", "Групи"],
        ]}
        className="mb-3 self-stretch [&>button]:flex-1"
      />
      {view === "groups" ? (
        <GroupLeague rows={groups} />
      ) : (
        <>
          <div className="mb-3 flex items-center gap-2">
            <TextTabs
              label="За який час"
              value={period}
              onChange={setPeriod}
              options={[
                ["week", "Тиждень"],
                ["month", "Місяць"],
              ]}
            />
            {groups.length > 1 && (
              <div className="ml-auto min-w-0">
                <Select
                  aria-label="Група"
                  value={groupId}
                  onChange={(event) => setGroupId(event.target.value)}
                  className={cn(SMALL_SELECT, "field-sizing-content w-auto max-w-full")}
                >
                  <option value="all">Усі групи</option>
                  {groups.map((row) => (
                    <option key={row.group.id} value={row.group.id}>
                      {row.group.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>
          {ranked.length === 0 && (
            <p className="mb-2 rounded-2xl bg-surface-muted px-3 py-2 text-xs font-semibold text-ink-muted">
              Приклад: так виглядатиме топ, коли діти пограють.
            </p>
          )}
          <ol className="flex flex-col gap-1">
            {(ranked.length === 0 ? DEMO_ROWS : shown.map(toLeaderRow)).map(
              (row, index) => (
                <li key={row.key}>
                  <LeaderRow row={row} place={index + 1} />
                </li>
              ),
            )}
          </ol>
          {ranked.length > RATING_SHOWN && (
            <button
              type="button"
              onClick={() => setShowAll((value) => !value)}
              className="mt-2 self-start rounded-full px-2 py-1 text-sm font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:shadow-focus"
            >
              {showAll ? "Тільки топ-5" : `Усі учні (${ranked.length})`}
            </button>
          )}
        </>
      )}
    </Panel>
  );
};

const ENCOURAGE_SHOWN = 4;

const needsCheer = (score: StudentScore) =>
  score.missedHomework > 0 ||
  score.quietDays === null ||
  score.quietDays >= QUIET_DAYS;

/** A gentle note on why the child is here: homework waiting, or a while since the last game. */
const cheerReason = (score: StudentScore) => {
  if (score.missedHomework > 0) {
    return score.missedHomework === 1
      ? "чекає одне домашнє"
      : `чекають ${score.missedHomework} ${plural(score.missedHomework, "домашнє", "домашніх", "домашніх")}`;
  }
  if (score.quietDays === null) return "ще не пробували ігор";
  return `востаннє грали ${score.quietDays} ${plural(score.quietDays, "день", "дні", "днів")} тому`;
};

/** «Кого підбадьорити»: children with homework waiting or who haven't played for a while, named, not counted. */
export const EncourageCard = ({ scores }: { scores: StudentScore[] }) => {
  const [showAll, setShowAll] = useState(false);
  const kids = scores
    .filter(needsCheer)
    .toSorted(
      (a, b) =>
        b.missedHomework - a.missedHomework ||
        (b.quietDays ?? Infinity) - (a.quietDays ?? Infinity),
    );
  const shown = showAll ? kids : kids.slice(0, ENCOURAGE_SHOWN);

  return (
    <Panel
      title="Кого підбадьорити"
      icon={HeartHandshake}
      tone="bg-pink-100 text-pink-700"
      hint="Діти, які чекають на домашнє або давно не грали. Похваліть їх на уроці чи напишіть батькам — дітям це дуже допомагає."
    >
      {kids.length === 0 ? (
        <p className="py-6 text-center text-sm font-semibold text-ink-muted">
          Усі діти в ритмі 💪
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-1">
            {shown.map((score) => (
              <li key={score.student.id}>
                <Link
                  href={`/teacher/groups/${score.group.id}/students/${score.student.id}`}
                  className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
                >
                  <GroupAvatar
                    avatar={score.student.avatar}
                    size="sm"
                    className="size-10 shrink-0 rounded-full"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-ink">
                      {score.student.name}
                    </span>
                    <span className="block truncate text-xs font-semibold text-ink-muted">
                      {score.group.name} · {cheerReason(score)}
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-ink-subtle"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {kids.length > ENCOURAGE_SHOWN && (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="mt-2 self-start rounded-full px-2 py-1 text-sm font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:shadow-focus"
        >
          {showAll ? "Згорнути" : `Ще ${kids.length - ENCOURAGE_SHOWN}`}
        </button>
      )}
    </Panel>
  );
};
