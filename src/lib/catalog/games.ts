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
      "Як у Quizlet: слово з одного боку, переклад з іншого. Перевертаєш і кажеш «Знаю» чи «Ще вчу».",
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
    description: "Картинка або слово і 3–4 кубики з варіантами.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "memory-pairs",
    category: "words",
    skill: "words",
    title: "Знайди пару",
    description: "Перевертаєш кубики: слово ↔ переклад.",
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
    description: "Слова-кубики зверху, переклади знизу: перетягни кожне слово до свого перекладу.",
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
      "Настільна гра на уроці: відповідаєш правильно — кидаєш кубик. Драбинки піднімають, гірки повертають назад.",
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
    description: "Слово з фото, а внизу кубики над лавою: встигни стрибнути на правильний переклад.",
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
    description: "Скласти слово з літер-кубиків.",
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
      "Граматика з системи: речення з пропуском і 3 варіанти. She ___ a book now.",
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
      "Граматика з системи: кубики-слова розсипані, треба скласти речення.",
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
      "Бачиш переклад — сам пишеш англійське слово. Риски підказують, скільки літер.",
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
      "Слова розсипані: there · an · apple · is. Дитина сама пише речення в правильному порядку.",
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
      "Граматика з системи: в реченні одне слово неправильне, треба його знайти.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "true-false",
    category: "words",
    skill: "words",
    title: "Правда чи ні",
    description: "«star — зірка?» Дитина каже: правда чи ні.",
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
    id: "listen-and-choose",
    deviceAnswers: true,
    category: "listening",
    skill: "listening",
    title: "Послухай і обери",
    description: "Браузер озвучує слово чи фразу, треба обрати правильне.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "listen-and-build",
    category: "listening",
    skill: "listening",
    title: "Почуй і збери",
    description: "Почув слово, склади його з літер-кубиків.",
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
      "YouTube-відео: зупинки з питаннями, питання після відео і текст з пропущеними словами.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "stand-sit",
    category: "movement",
    skill: "listening",
    title: "Руханка: встань — сядь",
    description: "Слово з фото і переклад: правильно — всі встають, ні — сідають. Розминка без балів.",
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
    description: "Одна дитина бачить слово з фото й показує його без слів, решта вгадує англійською.",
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
    description: "Дитина пояснює слово англійською, не називаючи його, клас вгадує. Хвилина на гравця. З пристроями слово бачить лише вибрана дитина.",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "word-bomb",
    category: "movement",
    skill: "speaking",
    title: "Бомба зі словами",
    description: "Бомба йде по колу: назви слово з теми й передай. У кого вибухне — міні-завдання.",
    hasLiveMode: false,
    liveOnly: true,
    comingLater: false,
  },
];

/** Games children can actually play today; the rest show "Пізніше" in the lesson form. */
export const PLAYABLE_GAME_IDS: GameId[] = GAMES.filter(
  (game) => !game.comingLater,
).map((game) => game.id);

export const findGame = (id: GameId) => GAMES.find((game) => game.id === id);

/** The skills a lesson trains, from its games, in the order of SKILLS. */
export const skillsOfGames = (gameIds: GameId[]): Skill[] => {
  const trained = new Set(gameIds.map((id) => findGame(id)?.skill));
  return SKILLS.filter((skill) => trained.has(skill));
};
