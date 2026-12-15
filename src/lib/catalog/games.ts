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
    title: "Картки",
    description:
      "Як у Quizlet: слово з одного боку, переклад з іншого. Перевертаєш і кажеш «Знаю» чи «Ще вчу».",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "quiz",
    category: "words",
    title: "Квіз",
    description: "Картинка або слово і 3–4 кубики з варіантами.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "memory-pairs",
    category: "words",
    title: "Знайди пару",
    description: "Перевертаєш кубики: слово ↔ переклад.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "drag-match",
    category: "words",
    title: "Перетягни до перекладу",
    description: "Слова-кубики зверху, переклади знизу: перетягни кожне слово до свого перекладу.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "board-race",
    category: "words",
    title: "Драбинки й гірки",
    description:
      "Настільна гра на уроці: відповідаєш правильно — кидаєш кубик. Драбинки піднімають, гірки повертають назад.",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "lava-floor",
    category: "words",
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
    title: "Збери слово",
    description: "Скласти слово з літер-кубиків.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "missing-word",
    category: "sentences",
    title: "Обери форму",
    description:
      "Граматика з системи: речення з пропуском і 3 варіанти. She ___ a book now.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "word-order",
    category: "sentences",
    title: "Збери речення",
    description:
      "Граматика з системи: кубики-слова розсипані, треба скласти речення.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "write-word",
    category: "words",
    title: "Напиши слово",
    description:
      "Бачиш переклад — сам пишеш англійське слово. Риски підказують, скільки літер.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "write-sentence",
    category: "sentences",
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
    title: "Правда чи ні",
    description: "«star — зірка?» Дитина каже: правда чи ні.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "read-and-answer",
    category: "reading",
    title: "Прочитай і дай відповідь",
    description: "Короткий текст на словах теми і 3–4 питання.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: true,
  },
  {
    id: "story-order",
    category: "reading",
    title: "Склади історію",
    description: "Розставити речення по порядку.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: true,
  },
  {
    id: "listen-and-choose",
    category: "listening",
    title: "Послухай і обери",
    description: "Браузер озвучує слово чи фразу, треба обрати правильне.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "listen-and-build",
    category: "listening",
    title: "Почуй і збери",
    description: "Почув слово, склади його з літер-кубиків.",
    hasLiveMode: false,
    liveOnly: false,
    comingLater: false,
  },
  {
    id: "video-quiz",
    category: "video",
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
    title: "Руханка: встань — сядь",
    description: "Слово з фото і переклад: правильно — всі встають, ні — сідають. Розминка без балів.",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "crocodile",
    category: "movement",
    title: "Крокодил",
    description: "Одна дитина бачить слово з фото й показує його без слів, решта вгадує англійською.",
    hasLiveMode: true,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "alias",
    category: "movement",
    title: "Еліас",
    description: "Дитина пояснює слово англійською, не називаючи його, клас вгадує. Хвилина на гравця.",
    hasLiveMode: false,
    liveOnly: true,
    comingLater: false,
  },
  {
    id: "word-bomb",
    category: "movement",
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
