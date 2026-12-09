import { courseStatus } from "@/app/teacher/groups/[groupId]/_components/course-status";
import { bookTitle, findBook } from "@/lib/catalog/books";
import { teacherNotices, unseenNotices } from "@/lib/notifications";
import { formatShortDay, nextLessonDates, type Weekday } from "@/lib/schedule";
import {
  finishedCount,
  type Group,
  type Lesson,
  type Student,
  type TeacherState,
} from "@/lib/teacher-store";

export const DAY_MS = 24 * 60 * 60 * 1000;

/** A child who hasn't played for this many days shows up under «Кого підбадьорити». */
export const QUIET_DAYS = 5;

const JS_DAY_TO_WEEKDAY: Weekday[] = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
];

/** Local calendar day, "YYYY-MM-DD". */
export const localDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const meetsOn = (group: Group, date: Date) =>
  (group.scheduleDays ?? []).includes(JS_DAY_TO_WEEKDAY[date.getDay()]);

/** Days in a row, up to today or yesterday, on which the child played anything. */
const streakOf = (days: Set<string>, now: number) => {
  const cursor = new Date(now);
  if (!days.has(localDay(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(localDay(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

/** Everything a child played: lessons, homework and their own word practice. */
const playsOf = (state: TeacherState) => [
  ...state.completions.map((item) => ({ ...item, points: 10 })),
  ...state.practices.map((item) => ({ ...item, points: 5 })),
];

export type GroupRow = {
  group: Group;
  book: string;
  unit: string | null;
  done: number;
  total: number;
  /** Share of the book's units finished, 0–100. */
  percent: number;
  students: number;
  activeThisWeek: number;
  /** Share of expected homework handed in, 0–100; null when nothing was set yet. */
  homeworkShare: number | null;
  today: boolean;
};

/** One row per group: where it is in the book and how active the children are. */
export const groupRows = (state: TeacherState, now: number): GroupRow[] => {
  const weekAgo = now - 7 * DAY_MS;
  const plays = playsOf(state);
  return state.groups.map((group) => {
    const lessons = state.lessons.filter(
      (lesson) => lesson.groupId === group.id,
    );
    const book = findBook(group.bookId, state.books);
    const course = book
      ? courseStatus({
          book,
          lessons,
          unitContents: state.units,
          feedback: state.feedback,
        })
      : null;
    const total = book?.units.length ?? 0;
    const done = course?.doneCount ?? 0;
    const students = state.students.filter(
      (student) => student.groupId === group.id,
    ).length;
    const homework = lessons.filter((lesson) => lesson.kind === "homework");
    const expected = homework.length * students;
    const submitted = homework.reduce(
      (sum, item) => sum + finishedCount(state.completions, item.id),
      0,
    );
    return {
      group,
      book: bookTitle(group.bookId, group.customBookTitle, state.books),
      unit: course?.currentUnit?.title ?? null,
      done,
      total,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
      students,
      activeThisWeek: new Set(
        plays
          .filter(
            (play) =>
              play.groupId === group.id &&
              new Date(play.finishedAt).getTime() >= weekAgo,
          )
          .map((play) => play.studentId),
      ).size,
      homeworkShare:
        expected > 0 ? Math.round((submitted / expected) * 100) : null,
      today: meetsOn(group, new Date(now)),
    };
  });
};

export type StudentScore = {
  student: Student;
  group: Group;
  points: number;
  games: number;
  streak: number;
  /** Whole days since the child last played; null if never. */
  quietDays: number | null;
  /** Homework past its deadline that the child hasn't done. */
  missedHomework: number;
};

/** Points for effort, not for right answers: a lesson or homework is 10, own practice is 5. */
export const studentScores = (
  state: TeacherState,
  now: number,
  periodDays: number,
): StudentScore[] => {
  const since = now - periodDays * DAY_MS;
  const plays = playsOf(state);
  const groupById = new Map(state.groups.map((group) => [group.id, group]));
  const today = localDay(new Date(now));
  const overdue = state.lessons.filter(
    (lesson) =>
      lesson.kind === "homework" &&
      lesson.dueDate !== null &&
      lesson.dueDate < today,
  );
  return state.students.flatMap((student) => {
    const group = groupById.get(student.groupId);
    if (!group) return [];
    const own = plays.filter((play) => play.studentId === student.id);
    const recent = own.filter(
      (play) => new Date(play.finishedAt).getTime() >= since,
    );
    const last = Math.max(
      ...own.map((play) => new Date(play.finishedAt).getTime()),
    );
    return [
      {
        student,
        group,
        points: recent.reduce((sum, play) => sum + play.points, 0),
        games: recent.length,
        streak: streakOf(
          new Set(own.map((play) => localDay(new Date(play.finishedAt)))),
          now,
        ),
        quietDays: own.length > 0 ? Math.floor((now - last) / DAY_MS) : null,
        missedHomework: overdue.filter(
          (lesson) =>
            lesson.groupId === group.id &&
            new Date(student.joinedAt).getTime() <
              new Date(`${lesson.dueDate}T23:59:59`).getTime() &&
            !state.completions.some(
              (completion) =>
                completion.lessonId === lesson.id &&
                completion.studentId === student.id,
            ),
        ).length,
      },
    ];
  });
};

export type TodaySlot = { group: Group; lesson: Lesson | undefined };

/** Groups meeting today, by time, each with the class lesson planned for today if there is one. */
export const todaySlots = (state: TeacherState, now: number): TodaySlot[] => {
  const today = localDay(new Date(now));
  return state.groups
    .filter((group) => meetsOn(group, new Date(now)))
    .toSorted((a, b) =>
      (a.scheduleTime ?? "99").localeCompare(b.scheduleTime ?? "99"),
    )
    .map((group) => ({
      group,
      lesson: state.lessons.find(
        (lesson) =>
          lesson.groupId === group.id &&
          lesson.kind === "lesson" &&
          lesson.date === today,
      ),
    }));
};

export type Todo = {
  id: string;
  kind: "inbox" | "deadline" | "lesson";
  text: string;
  href: string;
};

/** The short list of things to do: replies to check, deadlines, lessons to prepare. */
export const teacherTodos = (state: TeacherState, now: number): Todo[] => {
  const todos: Todo[] = [];
  const unseen = unseenNotices(
    teacherNotices(state),
    state.notificationsSeenAt,
  ).length;
  if (unseen > 0) {
    todos.push({
      id: "inbox",
      kind: "inbox",
      text: `Нові відповіді учнів: ${unseen}`,
      href: "/teacher/inbox",
    });
  }

  const today = localDay(new Date(now));
  const tomorrow = localDay(new Date(now + DAY_MS));
  const groupName = (id: string) =>
    state.groups.find((group) => group.id === id)?.name ?? "";
  for (const lesson of state.lessons) {
    if (
      lesson.kind !== "homework" ||
      (lesson.dueDate !== today && lesson.dueDate !== tomorrow)
    )
      continue;
    todos.push({
      id: `due-${lesson.id}`,
      kind: "deadline",
      text: `«${lesson.topic}» (${groupName(lesson.groupId)}): дедлайн ${lesson.dueDate === today ? "сьогодні" : "завтра"}`,
      href: `/teacher/groups/${lesson.groupId}?tab=homework`,
    });
  }

  for (const group of state.groups) {
    const nextDate = nextLessonDates(group.scheduleDays ?? [], 1)[0];
    if (!nextDate || nextDate > localDay(new Date(now + 2 * DAY_MS))) continue;
    const planned = state.lessons.some(
      (lesson) =>
        lesson.groupId === group.id &&
        lesson.kind === "lesson" &&
        lesson.date === nextDate,
    );
    if (planned) continue;
    todos.push({
      id: `plan-${group.id}`,
      kind: "lesson",
      text: `${group.name}: немає уроку на ${nextDate === today ? "сьогодні" : formatShortDay(nextDate)}`,
      href: `/teacher/groups/${group.id}/lessons/new?kind=lesson`,
    });
  }

  return todos;
};

export type WeekDay = {
  date: string;
  weekday: string;
  dayOfMonth: number;
  isToday: boolean;
  isPast: boolean;
  /** Groups meeting that day, by time; ready means a class lesson is planned for it. */
  slots: { group: Group; ready: boolean }[];
};

const weekdayFormatter = new Intl.DateTimeFormat("uk-UA", { weekday: "short" });

/**
 * A week, Monday to Sunday: who meets on each day and whether the lesson is ready.
 * weekOffset 0 is this week, -1 the last one, 1 the next.
 */
export const weekPlan = (
  state: TeacherState,
  now: number,
  weekOffset = 0,
): WeekDay[] => {
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(
    monday.getDate() - ((monday.getDay() + 6) % 7) + weekOffset * 7,
  );
  const today = localDay(new Date(now));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    const date = localDay(day);
    return {
      date,
      weekday: weekdayFormatter.format(day),
      dayOfMonth: day.getDate(),
      isToday: date === today,
      isPast: date < today,
      slots: state.groups
        .filter((group) => meetsOn(group, day))
        .toSorted((a, b) =>
          (a.scheduleTime ?? "99").localeCompare(b.scheduleTime ?? "99"),
        )
        .map((group) => ({
          group,
          ready: state.lessons.some(
            (lesson) =>
              lesson.groupId === group.id &&
              lesson.kind === "lesson" &&
              lesson.date === date,
          ),
        })),
    };
  });
};
