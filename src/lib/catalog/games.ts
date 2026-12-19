import { SKILLS, type Skill } from "@/lib/skills";

export type GameCategory =
  "words" | "sentences" | "reading" | "listening" | "video" | "movement";

export type GameId =
  | "flashcards"
  | "quiz"
  | "memory-pairs"
  | "drag-match"
  | "board-race"
  | "lava-floor"
  | "build-word"
  | "missing-word"
  | "word-order"
  | "find-mistake"
  | "write-word"
  | "write-sentence"
  | "true-false"
  | "read-and-answer"
  | "story-order"
  | "listen-and-choose"
  | "listen-and-build"
  | "listening-story"
  | "grammar-path"
  | "type-form"
  | "fix-sentence"
  | "team-chests"
  | "video-quiz"
  | "stand-sit"
  | "crocodile"
  | "alias"
  | "word-bomb";

export type Game = {
  id: GameId;
  category: GameCategory;
  /** The graded skill the game trains: words, grammar, listening or speaking. */
  skill: Skill;
  title: string;
  description: string;
  /** Has a mode where the teacher marks spoken answers during a live lesson. */
  hasLiveMode: boolean;
  /** Only makes sense during a live lesson, cannot be homework. */
  liveOnly: boolean;
  /** Planned but not part of the first build. */
  comingLater: boolean;
  /** Each answer has a countdown the teacher can tune. */
  timed?: boolean;
  /** In class the children can answer from their own devices. */
  deviceAnswers?: boolean;
};

export const GAME_CATEGORIES: { id: GameCategory; title: string }[] = [
  { id: "words", title: "Слова" },
  { id: "sentences", title: "Речення й граматика" },
  { id: "reading", title: "Читання" },
  { id: "listening", title: "Слухання" },
  { id: "video", title: "Відео" },
  { id: "movement", title: "Рух" },
];

export const GAMES: Game[] = [
  {
    id: "flashcards",
    category: "words",
    skill: "words",
    title: "Картки",
    description:
      "Слово ↔ переклад: «Знаю» чи «Ще вчу»",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "quiz",
    deviceAnswers: true,
    category: "words",
    skill: "words",
    title: "Квіз",
    description: "Обрати правильний варіант із 3–4",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "memory-pairs",
    category: "words",
    skill: "words",
    title: "Знайди пару",
    description: "Знайти пари: слово ↔ переклад",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "drag-match",
    deviceAnswers: true,
    category: "words",
    skill: "words",
    title: "Перетягни до перекладу",
    description: "Перетягнути слова до перекладів",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "board-race",
    category: "words",
    skill: "words",
    title: "Драбинки й гірки",
    description:
      "Правильна відповідь — кидок кубика",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "team-chests",
    category: "words",
    skill: "words",
    title: "Командні скрині",
    description:
      "2–4 команди відкривають скрині з призами",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "lava-floor",
    deviceAnswers: true,
    category: "words",
    skill: "words",
    title: "Підлога — лава",
    description: "Стрибнути на правильний переклад, поки не піднялась лава",
    timed: true,
    hasLiveMode: true,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "build-word",
    category: "words",
    skill: "words",
    title: "Збери слово",
    description: "Скласти слово з літер",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "missing-word",
    deviceAnswers: true,
    category: "sentences",
    skill: "grammar",
    title: "Обери форму",
    description:
      "Обрати одне з трьох: She ___ a book now",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "word-order",
    deviceAnswers: true,
    category: "sentences",
    skill: "grammar",
    title: "Збери речення",
    description:
      "Скласти речення з кубиків-слів",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "write-word",
    deviceAnswers: true,
    category: "words",
    skill: "words",
    title: "Напиши слово",
    description:
      "Написати слово за перекладом",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "write-sentence",
    deviceAnswers: true,
    category: "sentences",
    skill: "grammar",
    title: "Напиши речення",
    description:
      "Написати речення з розсипаних слів",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "grammar-path",
    category: "sentences",
    skill: "grammar",
    title: "Граматична стежка",
    description:
      "Міні-урок: правило й чотири вправи від легкої до складної",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "type-form",
    category: "sentences",
    skill: "grammar",
    title: "Впиши форму",
    description: "Написати форму самому: My dad ___ (drink) coffee",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "fix-sentence",
    category: "sentences",
    skill: "grammar",
    title: "Виправ речення",
    description: "Знайти помилку й написати правильно",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "find-mistake",
    category: "sentences",
    skill: "grammar",
    title: "Знайди помилку",
    description:
      "Знайти неправильне слово в реченні",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "true-false",
    category: "words",
    skill: "words",
    title: "Правда чи ні",
    description: "«star — зірка?» Правда чи ні",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "read-and-answer",
    category: "reading",
    skill: "grammar",
    title: "Прочитай і дай відповідь",
    description: "Короткий текст на словах теми і 3–4 питання.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: true,
  },
  {
    id: "story-order",
    category: "reading",
    skill: "grammar",
    title: "Склади історію",
    description: "Розставити речення по порядку.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: true,
  },
  {
    id: "listening-story",
    category: "listening",
    skill: "listening",
    title: "Аудіювання з картинками",
    description:
      "Послухати й вставити слова під картинки",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "listen-and-choose",
    deviceAnswers: true,
    category: "listening",
    skill: "listening",
    title: "Послухай і обери",
    description: "Почути слово й обрати правильне",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "listen-and-build",
    category: "listening",
    skill: "listening",
    title: "Почуй і збери",
    description: "Почути слово й скласти з літер",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "video-quiz",
    deviceAnswers: true,
    category: "video",
    skill: "listening",
    title: "Дивись і відповідай",
    description:
      "YouTube-відео з питаннями",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "stand-sit",
    category: "movement",
    skill: "listening",
    title: "Руханка: встань — сядь",
    description: "Правильний переклад — встали, ні — сіли",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "crocodile",
    deviceAnswers: true,
    category: "movement",
    skill: "speaking",
    title: "Крокодил",
    description: "Показати слово без слів, клас вгадує",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "alias",
    deviceAnswers: true,
    category: "movement",
    skill: "speaking",
    title: "Еліас",
    description: "Пояснити слово англійською за хвилину",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "word-bomb",
    category: "movement",
    skill: "speaking",
    title: "Бомба зі словами",
    description: "Назвати слово й передати бомбу",
    hasLiveMode: false,
    liveOnly: true,
    comingLater: false,
  },
];

/** Games children can actually play today; the rest show "Пізніше" in the lesson form. */
export const PLAYABLE_GAME_IDS: GameId[] = GAMES.filter(
  (game) => !game.comingLater,
).map((game) => game.id);

/** These bring their own content, so the lesson needs no words for them. */
const OWN_CONTENT_GAMES: GameId[] = ["video-quiz", "listening-story"];
export const needsLessonWords = (id: GameId) => !OWN_CONTENT_GAMES.includes(id);

export const findGame = (id: GameId) => GAMES.find((game) => game.id === id);

/** The skills a lesson trains, from its games, in the order of SKILLS. */
export const skillsOfGames = (gameIds: GameId[]): Skill[] => {
  const trained = new Set(gameIds.map((id) => findGame(id)?.skill));
  return SKILLS.filter((skill) => trained.has(skill));
};
