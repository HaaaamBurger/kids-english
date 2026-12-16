"use client";

import { nextLessonDates } from "@/lib/schedule";
import { localDay } from "@/lib/student-stats";
import type { GameId } from "@/lib/catalog/games";
import {
  appendRecords,
  newId,
  removeGroup,
  removeStudent,
  type Group,
  type Lesson,
  type LessonCompletion,
  type LessonFeedback,
} from "@/lib/teacher-store";
import type { ParentNote } from "./parent-data";

/*
  A made-up child to look at the parents' cabinet before real children join.
  Development only, and only in this browser: dates are counted back from today.
*/

const at = (daysAgo: number, hour = 17) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const CLOTHES = [
  "scarf — шарф",
  "hat — шапка",
  "gloves — рукавички",
  "coat — пальто",
  "boots — чоботи",
];
const HOUSE = ["kitchen — кухня", "bedroom — спальня", "bathroom — ванна"];
const FOOD = ["apple — яблуко", "bread — хліб", "milk — молоко"];

const DEMO_INVITE_CODE = "DEMO00";
/** The demo child joined this many days before it was added. */
const DEMO_JOINED_DAYS_AGO = 70;

export const isDemoGroup = (group?: Group) =>
  group?.inviteCode === DEMO_INVITE_CODE;

/** The demo group is dated this many days before the demo child was added. */
const DEMO_GROUP_DAYS_AGO = 30;

/** The day a demo child was added, counted from its group's date (the same for old and new ones). */
export const demoAddedOn = (group: Group) => {
  const date = new Date(group.createdAt);
  date.setDate(date.getDate() + DEMO_GROUP_DAYS_AGO);
  return date;
};

/** Deletes a demo child together with its own demo group and the group's lessons. */
export const removeDemoChild = (studentId: string, groupId: string) => {
  removeStudent(studentId);
  removeGroup(groupId);
};

/*
  Demo only: the made-up teacher's feedback for the demo child's last held lesson, written once
  when that lesson has none yet, so the full «Відгук вчительки» can be seen. Real children never get it.
*/
/** Lessons already given demo feedback in this page load: React may run the effect twice. */
const filledLessons = new Set<string>();

export const fillDemoFeedback = (
  studentId: string,
  groupId: string,
  lessonId: string,
  words: string[],
) => {
  if (filledLessons.has(lessonId)) return;
  filledLessons.add(lessonId);
  // Marks and words to repeat: extras only the parents' cabinet reads.
  const note: ParentNote = {
    studentId,
    text: "Соломія сама замовила обід у грі «Кафе»: I would like bread and milk, please. Вимова вже набагато впевненіша!",
    scores: { grammar: 4, listening: 5, speaking: 5, words: 4 },
    repeatWords: words.slice(0, 3),
  };
  appendRecords({
    groups: [],
    lessons: [],
    students: [],
    completions: [],
    practices: [],
    messages: [],
    feedback: [
      {
        id: newId(),
        lessonId,
        groupId,
        mood: "good",
        text: "",
        studentNotes: [note],
        legendaryDropped: false,
        createdAt: new Date().toISOString(),
      },
    ],
  });
};

/** Adds the demo group with one child and returns the child's id. */
export const addDemoChild = () => {
  const groupId = newId();
  const studentId = newId();
  const lessonNow = newId();
  const lessonBefore = newId();
  const homeworkOpen = newId();
  const homeworkDone = newId();
  const homeworkWords = newId();
  const lessonNext = newId();
  const nextDate = nextLessonDates(["tue", "fri"], 1)[0];

  const practice = (
    daysAgo: number,
    minutes: number,
    words: string[],
    mistakes: string[],
  ) => ({
    id: newId(),
    studentId,
    groupId,
    words,
    mistakes,
    durationMs: minutes * 60_000,
    finishedAt: at(daysAgo).toISOString(),
  });

  // Marks and words to repeat: extras only the parents' cabinet reads.
  const demoNote: ParentNote = {
    studentId,
    text: "Сьогодні вперше сама розповіла про свій одяг англійською. Дуже пишаюся!",
    scores: { grammar: 4, listening: 4, speaking: 5, words: 4 },
    repeatWords: ["gloves — рукавички", "coat — пальто", "boots — чоботи"],
  };

  // Ten weeks of history before the recent lessons: class lessons twice a week with the
  // teacher's stars, two tests, and weekly homework — mostly on time, one late, one missed.
  const history = demoHistory(studentId, groupId);

  appendRecords({
    groups: [
      {
        id: groupId,
        name: "Sunny Bees (тест)",
        studentCount: 1,
        worldId: "blocks",
        bookId: "go-getter-3",
        scheduleDays: ["tue", "fri"],
        scheduleTime: "16:00",
        currentLevel: "A1",
        targetLevel: "A2",
        inviteCode: DEMO_INVITE_CODE,
        createdAt: at(DEMO_GROUP_DAYS_AGO).toISOString(),
      },
    ],
    students: [
      {
        id: studentId,
        groupId,
        name: "Соломія",
        avatar: { kind: "preset", id: "block-kubik" },
        joinedAt: at(DEMO_JOINED_DAYS_AGO).toISOString(),
      },
    ],
    lessons: [
      ...history.lessons,
      {
        id: lessonNow,
        groupId,
        kind: "lesson",
        unitId: "go-getter-3-u3",
        topic: "Clothes",
        words: CLOTHES,
        gameIds: ["flashcards", "quiz"],
        dueDate: null,
        date: localDay(at(2)),
        grammarTopic: "Present Continuous",
        createdAt: at(5).toISOString(),
      },
      {
        id: lessonBefore,
        groupId,
        kind: "lesson",
        unitId: "go-getter-3-u2",
        topic: "My house",
        words: HOUSE,
        gameIds: ["quiz"],
        dueDate: null,
        date: localDay(at(9)),
        createdAt: at(12).toISOString(),
      },
      {
        id: homeworkOpen,
        groupId,
        kind: "homework",
        unitId: "go-getter-3-u3",
        topic: "Гра «Memory» + фото зошита",
        words: CLOTHES,
        gameIds: ["flashcards", "quiz"],
        dueDate: localDay(at(-1)),
        writtenTask: "Вправа 4 у зошиті",
        createdAt: at(2).toISOString(),
      },
      {
        id: homeworkDone,
        groupId,
        kind: "homework",
        unitId: "go-getter-3-u2",
        topic: "Слова про дім",
        words: HOUSE,
        gameIds: ["quiz"],
        dueDate: localDay(at(6)),
        createdAt: at(9).toISOString(),
      },
      {
        id: homeworkWords,
        groupId,
        kind: "homework",
        unitId: "go-getter-3-u3",
        topic: "Слова про одяг: квіз",
        words: CLOTHES,
        gameIds: ["quiz"],
        dueDate: localDay(at(-5)),
        createdAt: at(2).toISOString(),
      },
      ...(nextDate
        ? [
            {
              id: lessonNext,
              groupId,
              kind: "lesson" as const,
              unitId: "go-getter-3-u4",
              topic: "Food",
              words: FOOD,
              gameIds: ["flashcards" as const],
              dueDate: null,
              date: nextDate,
              createdAt: at(1).toISOString(),
            },
          ]
        : []),
    ],
    completions: [
      ...history.completions,
      {
        id: newId(),
        studentId,
        groupId,
        lessonId: homeworkDone,
        results: [
          { gameId: "quiz", correct: 4, total: 5, mistakes: ["bedroom"] },
        ],
        stickerId: "emerald",
        durationMs: 12 * 60_000,
        finishedAt: at(8).toISOString(),
      },
    ],
    practices: [
      practice(3, 22, ["scarf", "hat", "coat"], ["coat"]),
      practice(2, 15, ["scarf", "hat"], []),
      practice(1, 9, ["gloves", "hat"], []),
      practice(0, 19, ["gloves", "boots", "coat"], ["boots"]),
      practice(8, 30, ["kitchen", "bathroom"], []),
    ],
    feedback: [
      ...history.feedback,
      {
        id: newId(),
        lessonId: lessonNow,
        groupId,
        mood: "super",
        text: "",
        studentNotes: [demoNote],
        legendaryDropped: false,
        createdAt: at(2, 18).toISOString(),
      },
    ],
    messages: [
      {
        id: newId(),
        studentId,
        groupId,
        from: "teacher",
        text: "Добрий день! Це тестовий чат: пишіть сюди питання про уроки й домашні.",
        sentAt: at(1, 19).toISOString(),
      },
    ],
  });

  return studentId;
};

/* ───────────── Demo history ───────────── */

const UNITS: { unitId: string; topic: string; words: string[] }[] = [
  {
    unitId: "go-getter-3-u1",
    topic: "Family",
    words: ["mum — мама", "dad — тато", "sister — сестра"],
  },
  { unitId: "go-getter-3-u2", topic: "My house", words: HOUSE },
  { unitId: "go-getter-3-u3", topic: "Clothes", words: CLOTHES },
];

const unitAt = (daysAgo: number) =>
  daysAgo > 40 ? UNITS[0] : daysAgo > 12 ? UNITS[1] : UNITS[2];

/** Class lessons before the recent two, days ago; the tests are on two of them. */
const LESSON_DAYS = [
  5, 12, 16, 19, 23, 26, 30, 33, 37, 40, 44, 47, 51, 54, 58, 61, 65,
];
const TEST_DAYS: Record<number, string> = {
  23: "Контрольна · Unit 2 · My house",
  51: "Контрольна · Unit 1 · Family",
};

const COMMENTS = [
  "Уважно слухала і швидко відповідала на питання.",
  "Сміливо говорила, хоча ще шукає слова.",
  "Добре запам'ятала нові слова, граматику ще треба закріпити.",
  "Сама склала кілька речень — молодець!",
  "Трохи втомилася наприкінці, але слова знає.",
  "Активно працювала в парі, вимова покращується.",
];

/** Stars that slowly grow over the weeks, with an ordinary wobble. */
const markFor = (daysAgo: number, skill: number) => {
  const growth = (65 - daysAgo) / 65; // 0 long ago → 1 now
  const wobble = [0, 0.6, -0.4, 0.3, -0.6, 0.5][(daysAgo + skill * 2) % 6];
  const base = [3, 3.4, 2.8, 3.6][skill]; // grammar, listening, speaking, words
  return Math.max(1, Math.min(5, Math.round(base + growth * 1.4 + wobble)));
};

/** Weekly homework: created on a lesson day, due four days later. */
const HOMEWORK: {
  daysAgo: number;
  title: string;
  games: GameId[];
  /** Days after the deadline it was handed in (negative: before); null — never. */
  handedIn: number | null;
}[] = [
  {
    daysAgo: 16,
    title: "Кімнати: квіз і пропущене слово",
    games: ["quiz", "missing-word"],
    handedIn: -1,
  },
  {
    daysAgo: 23,
    title: "Послухай і вибери: меблі",
    games: ["listen-and-choose", "quiz"],
    handedIn: -2,
  },
  {
    daysAgo: 30,
    title: "There is / There are",
    games: ["missing-word", "word-order"],
    handedIn: 2,
  },
  {
    daysAgo: 37,
    title: "Слова про дім",
    games: ["quiz", "listen-and-choose"],
    handedIn: -1,
  },
  {
    daysAgo: 44,
    title: "Have got: речення",
    games: ["word-order", "missing-word"],
    handedIn: null,
  },
  {
    daysAgo: 51,
    title: "Моя родина: квіз",
    games: ["quiz", "listen-and-choose"],
    handedIn: -3,
  },
  {
    daysAgo: 58,
    title: "Слова про сім'ю",
    games: ["quiz", "missing-word"],
    handedIn: -1,
  },
  {
    daysAgo: 65,
    title: "Привітання і знайомство",
    games: ["listen-and-choose"],
    handedIn: 0,
  },
];

const demoHistory = (studentId: string, groupId: string) => {
  const lessons: Lesson[] = [];
  const feedback: LessonFeedback[] = [];
  const completions: LessonCompletion[] = [];

  LESSON_DAYS.forEach((daysAgo, index) => {
    const unit = unitAt(daysAgo);
    const test = TEST_DAYS[daysAgo];
    const lessonId = newId();
    lessons.push({
      id: lessonId,
      groupId,
      kind: "lesson",
      unitId: unit.unitId,
      topic: test ?? unit.topic,
      words: unit.words,
      gameIds: ["quiz"],
      dueDate: null,
      date: localDay(at(daysAgo)),
      createdAt: at(daysAgo + 3).toISOString(),
    });
    const note: ParentNote = {
      studentId,
      text: test
        ? daysAgo === 23
          ? "Слова теми знає добре, у реченнях з «there is / there are» ще плутається."
          : "Впевнено написала контрольну, найкраще — аудіювання."
        : COMMENTS[index % COMMENTS.length],
      scores: {
        grammar: markFor(daysAgo, 0),
        listening: markFor(daysAgo, 1),
        speaking: markFor(daysAgo, 2),
        words: markFor(daysAgo, 3),
      },
      isTest: Boolean(test),
    };
    feedback.push({
      id: newId(),
      lessonId,
      groupId,
      mood: "good",
      text: "",
      studentNotes: [note],
      legendaryDropped: false,
      createdAt: at(daysAgo, 18).toISOString(),
    });
  });

  HOMEWORK.forEach(({ daysAgo, title, games, handedIn }, index) => {
    const unit = unitAt(daysAgo);
    const lessonId = newId();
    const due = daysAgo - 4;
    lessons.push({
      id: lessonId,
      groupId,
      kind: "homework",
      unitId: unit.unitId,
      topic: title,
      words: unit.words,
      gameIds: games,
      dueDate: localDay(at(due)),
      createdAt: at(daysAgo).toISOString(),
    });
    if (handedIn === null) return;
    completions.push({
      id: newId(),
      studentId,
      groupId,
      lessonId,
      results: games.map((gameId, game) => {
        const total = 6;
        const correct = Math.max(2, total - ((index + game * 2) % 3));
        return { gameId, correct, total, mistakes: [] };
      }),
      stickerId: "emerald",
      durationMs: 10 * 60_000,
      finishedAt: at(due - handedIn).toISOString(),
    });
  });

  return { lessons, feedback, completions };
};

/** Demo children already given their history in this page load: React may run the effect twice. */
const filledHistory = new Set<string>();

/*
  A demo child added before the history existed has only a couple of lessons, so «Статистика»
  shows dashes. Gives it the same ten weeks once; real children never get it.
*/
export const fillDemoHistory = (studentId: string, groupId: string) => {
  if (filledHistory.has(studentId)) return;
  filledHistory.add(studentId);
  const history = demoHistory(studentId, groupId);
  appendRecords({
    groups: [],
    students: [],
    practices: [],
    messages: [],
    lessons: history.lessons,
    completions: history.completions,
    feedback: history.feedback,
  });
};

/* ───────────── This week ───────────── */

/** Days since this week's Monday: 0 on Monday. */
const daysSinceMonday = () => (new Date().getDay() + 6) % 7;

/** Demo children already given this week's marks in this page load. */
const filledWeek = new Set<string>();

/*
  The ten weeks end five days ago, so «Тиждень» would be empty by Monday. Adds this week's lesson
  (marked on all four skills, with a comment) and a homework handed in this week. Yesterday, or
  this morning on a Monday; the overview calls it again each new week.
*/
const thisWeekNote = (studentId: string) => {
  const note: ParentNote = {
    studentId,
    text: "Сама склала кілька речень за темою і майже без підказок зрозуміла аудіо. Говорить сміливіше!",
    scores: { grammar: 4, listening: 5, speaking: 4, words: 5 },
  };
  return note;
};

export const fillDemoThisWeek = (
  studentId: string,
  groupId: string,
  /** The group's latest lesson: this week continues its unit, so «Наступний урок» stays right. */
  latest?: Pick<Lesson, "unitId" | "topic" | "words">,
) => {
  const key = `${studentId}:${localDay(at(daysSinceMonday()))}`;
  if (filledWeek.has(key)) return;
  filledWeek.add(key);

  const day = daysSinceMonday() === 0 ? 0 : 1;
  const hour = day === 0 ? 9 : 16;
  const unit = latest ?? UNITS[2];
  const lessonId = newId();
  const homeworkId = newId();
  const games: GameId[] = ["listen-and-choose", "word-order", "quiz"];

  appendRecords({
    groups: [],
    students: [],
    practices: [],
    messages: [],
    lessons: [
      {
        id: lessonId,
        groupId,
        kind: "lesson",
        unitId: unit.unitId,
        topic: unit.topic,
        words: unit.words ?? [],
        gameIds: ["quiz"],
        dueDate: null,
        date: localDay(at(day)),
        createdAt: at(day + 3).toISOString(),
      },
      {
        id: homeworkId,
        groupId,
        kind: "homework",
        unitId: unit.unitId,
        topic: `${unit.topic}: послухай і склади речення`,
        words: unit.words ?? [],
        gameIds: games,
        dueDate: localDay(at(-2)),
        createdAt: at(5).toISOString(),
      },
    ],
    feedback: [
      {
        id: newId(),
        lessonId,
        groupId,
        mood: "good",
        text: "",
        studentNotes: [thisWeekNote(studentId)],
        legendaryDropped: false,
        createdAt: at(day, hour + 1).toISOString(),
      },
    ],
    completions: [
      {
        id: newId(),
        studentId,
        groupId,
        lessonId: homeworkId,
        results: [
          { gameId: "listen-and-choose", correct: 6, total: 6, mistakes: [] },
          { gameId: "word-order", correct: 5, total: 6, mistakes: [] },
          { gameId: "quiz", correct: 6, total: 6, mistakes: [] },
        ],
        stickerId: "emerald",
        durationMs: 12 * 60_000,
        finishedAt: at(day, hour - 1).toISOString(),
      },
      // Replays on the three days before, so «дні поспіль» has something to count.
      ...[1, 2, 3].map((back) => ({
        id: newId(),
        studentId,
        groupId,
        lessonId: homeworkId,
        results: [
          {
            gameId: "quiz" as GameId,
            correct: 4 + (back % 2),
            total: 6,
            mistakes: [],
          },
        ],
        stickerId: "emerald",
        durationMs: 6 * 60_000,
        finishedAt: at(day + back, 18).toISOString(),
      })),
    ],
  });
};
