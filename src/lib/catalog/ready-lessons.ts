import type { Lesson } from "../teacher-store";
import type { VideoStopTask } from "../video-quiz";
import { christmasLesson } from "./christmas-lesson";

/*
  Ready lessons: the teacher can show one to the class straight from the library («Показати»),
  or copy it into a group, where «Готовий урок» fills the new-lesson form. Nothing is saved until she presses save.
*/

type ReadyLesson = {
  id: string;
  title: string;
  build: (groupId: string) => Lesson;
};

const stop = (
  id: string,
  at: number,
  question: string,
  answer: { options: string[]; right: number } | { typed: string },
): VideoStopTask =>
  "typed" in answer
    ? { id, kind: "stop", at, question, options: [], answer: 0, typed: answer.typed }
    : { id, kind: "stop", at, question, options: answer.options, answer: answer.right };

const WINTER_GROUPS = [
  {
    id: "wg-winter-weather",
    title: "Weather",
    words: [
      "winter — зима",
      "snow — сніг",
      "snowflake — сніжинка",
      "ice — лід",
      "icicle — бурулька",
      "wind — вітер",
      "cold — холодний",
      "freezing — дуже холодний, морозний",
    ],
  },
  {
    id: "wg-winter-clothes",
    title: "Clothes",
    words: [
      "hat — шапка",
      "scarf — шарф",
      "gloves — рукавички",
      "mittens — рукавиці",
      "coat — пальто",
      "jumper — светр",
      "boots — чоботи",
    ],
  },
  {
    id: "wg-winter-fun",
    title: "Winter fun",
    words: [
      "snowman — сніговик",
      "snowball — сніжка",
      "sledge — санки",
      "skates — ковзани",
      "skis — лижі",
      "cupcake — кекс",
    ],
  },
  {
    id: "wg-winter-actions",
    title: "Actions",
    words: [
      "make a snowman — ліпити сніговика",
      "throw snowballs — кидати сніжки",
      "climb — лізти, дертися",
      "slip — посковзнутися",
      "shout — кричати",
      "shiver — тремтіти від холоду",
      "window — вікно",
      "rope — мотузка",
    ],
  },
];

export const WINTER_COVER = "/covers/winter.webp";

/** The lesson's picture: its own, or the winter one for winter lessons made before covers existed. */
export const lessonCover = (lesson: { cover?: string; topic: string }) =>
  lesson.cover ?? (/winter|зим/i.test(lesson.topic) ? WINTER_COVER : undefined);

const termOf = (line: string) => line.split("—")[0]?.trim() ?? line;

const winter = (groupId: string): Lesson => ({
  id: "ready-winter",
  groupId,
  kind: "lesson",
  unitId: null,
  topic: "Winter ❄️",
  cover: WINTER_COVER,
  words: WINTER_GROUPS.flatMap((group) => group.words),
  wordGroups: WINTER_GROUPS.map((group) => ({
    id: group.id,
    title: group.title,
    terms: group.words.map(termOf),
  })),
  grammarTopic: "Present Continuous",
  gameIds: [
    "flashcards",
    "quiz",
    "memory-pairs",
    "video-quiz",
    "listen-and-choose",
    "missing-word",
    "write-word",
    "word-order",
  ],
  // LARVA «Ice»: the first episode of the video runs 0:08–2:38.
  video: {
    url: "https://www.youtube.com/watch?v=m2CiLRxCqfA",
    start: 8,
    end: 158,
    tasks: [
      stop("winter-v1", 14, "The yellow worm … a snowman.", {
        options: ["is making", "is eating", "is cooking", "is drinking"],
        right: 0,
      }),
      stop("winter-v2", 18, "Where is the red worm?", {
        typed: "in the house/the house/house/at home/home/inside",
      }),
      stop("winter-v3", 20, "What is the red worm wearing?", {
        options: ["a hat", "a scarf", "gloves"],
        right: 0,
      }),
      stop("winter-v4", 28, "The worms are …", {
        options: ["shouting", "sleeping", "dancing", "singing"],
        right: 0,
      }),
      stop("winter-v5", 35, "Is it day or night?", {
        typed: "night/at night/it is night/it's night",
      }),
      stop("winter-v6", 41, "Translate: Їм дуже холодно.", {
        typed: "they are very cold/they're very cold/they are cold/they're cold",
      }),
      stop("winter-v7", 57, "What are the worms doing?", {
        options: ["climbing", "swimming", "skiing", "skating"],
        right: 0,
      }),
      stop("winter-v8", 82, "Translate: Черв'яки замерзають. (freeze)", {
        typed:
          "the worms are freezing/the worms're freezing/they are freezing/they're freezing",
      }),
      stop("winter-v9", 150, "Where are the worms now?", {
        options: ["in the house", "on the roof", "in the snow"],
        right: 0,
      }),
      stop("winter-v10", 156, "What are the worms looking at?", {
        options: ["a cupcake", "a snowman", "a TV"],
        right: 0,
      }),
    ],
  },
  scenario: {
    warmup: { flashcards: true },
    explain: { grammar: true },
    speaking: {
      questions: [
        "What do you wear in winter?",
        "Can you make a snowman?",
        "What are you doing now?",
        "Do you like snow? Why?",
      ],
    },
    exitTask: "Name three winter clothes.",
  },
  dueDate: null,
  createdAt: new Date().toISOString(),
});

export const READY_LESSONS: ReadyLesson[] = [
  { id: "winter", title: "Winter ❄️", build: winter },
  { id: "christmas", title: "Christmas 🎄", build: christmasLesson },
];

export const findReadyLesson = (id: string | null) =>
  READY_LESSONS.find((lesson) => lesson.id === id);
