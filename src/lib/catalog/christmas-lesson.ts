import type { LessonSong, SongWord } from "../song";
import type { Lesson, NewLesson } from "../teacher-store";

/* The ready «Christmas» lesson: the poster words, songs to listen to, polite questions, at/on Christmas, speaking and a market dialogue. */

const word = (term: string, translation: string, extra: Partial<SongWord> = {}): SongWord => ({
  term,
  translation,
  isSlang: false,
  note: "",
  isKey: false,
  ...extra,
});

/**
 * «Last Christmas» (Wham!): a lyric video, so the words are on the screen while it plays. The official clips refuse to
 * play outside YouTube; this upload plays right on the slide (checked December 2026), and the slide offers YouTube if
 * it stops. The lyrics aren't copied here: the teacher can paste them in «Редагувати» → «Пісня».
 */
const LAST_CHRISTMAS: LessonSong = {
  title: "Last Christmas",
  url: "https://www.youtube.com/watch?v=T8yRhg-y7Is",
  lyrics: "",
  words: [
    word("last Christmas", "минулого Різдва", { isKey: true }),
    word("gave", "віддав, подарував (give — gave)", { isKey: true }),
    word("heart", "серце", { isKey: true }),
    word("the very next day", "вже наступного дня", { isKey: true }),
    word("give away", "віддати комусь іншому", { isKey: true, note: "give it away — віддати те, що тобі подарували" }),
    word("this year", "цього року", { isKey: true }),
    word("save", "вберегти, врятувати", { isKey: true }),
    word("tears", "сльози", { isKey: true }),
    word("someone", "хтось", { isKey: true }),
    word("special", "особливий", { isKey: true }),
  ],
};

const key = (term: string, translation: string): SongWord => word(term, translation, { isKey: true });

/**
 * Two more songs with their words on the screen. «Carol of the Bells» plays on the slide; the official «Somewhere in My
 * Memory» video refuses to play outside YouTube, so it opens there. Only the key words are here, not the lyrics.
 */
const LISTENING_SONGS: LessonSong[] = [
  {
    title: "Carol of the Bells",
    url: "https://www.youtube.com/watch?v=0hsP8M2W8ss",
    lyrics: "",
    words: [
      key("bells", "дзвіночки"),
      key("ring", "дзвонити"),
      key("sweet", "милий, ніжний"),
      key("silver", "срібний"),
      key("Christmas", "Різдво"),
      key("merry", "веселий"),
      key("cheer", "радість"),
      key("song", "пісня"),
      key("young", "молодий"),
      key("old", "старий"),
    ],
  },
  {
    title: "Somewhere in My Memory",
    url: "https://www.youtube.com/watch?v=rHnG3WxxFOA",
    opensOnYouTube: true,
    lyrics: "",
    words: [
      key("memory", "пам'ять, спогад"),
      key("candles", "свічки"),
      key("window", "вікно"),
      key("fire", "вогонь"),
      key("gingerbread", "імбирне печиво"),
      key("moments", "миті"),
      key("people", "люди"),
      key("faces", "обличчя"),
      key("happy", "щасливий"),
    ],
  },
];

export const CHRISTMAS_TOPIC = "Christmas 🎄";

/** The lesson itself, e.g. to put into a group. */
export const christmasLessonContent = (groupId: string): NewLesson => ({
  groupId,
  kind: "lesson",
  unitId: null,
  topic: CHRISTMAS_TOPIC,
  cover: "/covers/christmas.webp",
  date: null,
  dueDate: null,
  words: [
    "Christmas tree — ялинка",
    "star — зірка",
    "lights — гірлянда",
    "decorations — прикраси",
    "bell — дзвіночок",
    "candle — свічка",
    "wreath — вінок",
    "fireplace — камін",
    "snow — сніг",
    "snowman — сніговик",
    "snowflake — сніжинка",
    "winter — зима",
    "gingerbread man — імбирний чоловічок",
    "candy cane — льодяник",
    "cookies — печиво",
    "hot chocolate — гарячий шоколад",
    "Santa Claus — Санта Клаус",
    "reindeer — північний олень",
    "sleigh — сани",
    "elf — ельф",
    "present — подарунок",
    "stocking — шкарпетка для подарунків",
    "card — листівка",
    "cosy — затишний",
    "bright — яскравий",
    "shiny — блискучий",
    "snowy — сніжний",
    "cold — холодний",
    "delicious — смачний",
    "magical — чарівний",
    "happy — щасливий",
    "decorate the tree — прикрашати ялинку",
    "wrap presents — пакувати подарунки",
    "sing carols — співати колядки",
    "make a snowman — ліпити сніговика",
    "give presents — дарувати подарунки",
    "get presents — отримувати подарунки",
    "celebrate — святкувати",
    "make a wish — загадати бажання",
    "Merry Christmas! — Веселого Різдва!",
    "Happy New Year! — Щасливого Нового року!",
    "Christmas Eve — Святвечір",
    "New Year's Eve — переддень Нового року",
    "at Christmas — на Різдво, у різдвяні дні (свято загалом — at)",
    "on Christmas Day — у сам день Різдва (конкретний день — on)",
    "On Christmas Eve my family… — На Святвечір моя родина…",
    "We decorate the tree with… — Ми прикрашаємо ялинку…",
    "There is a … under our tree. — Під нашою ялинкою є…",
    "I want a … for Christmas. — Я хочу … на Різдво.",
    "My favourite part is… — Найбільше я люблю…",
    "I feel happy because… — Я щасливий/щаслива, бо…",
  ],
  wordGroups: [
    { id: "tree-home", title: "Christmas Tree & Home", terms: ["Christmas tree", "star", "lights", "decorations", "bell", "candle", "wreath", "fireplace"] },
    { id: "winter", title: "Winter", terms: ["snow", "snowman", "snowflake", "winter"] },
    { id: "treats", title: "Treats", terms: ["gingerbread man", "candy cane", "cookies", "hot chocolate"] },
    { id: "santa-presents", title: "Santa & Presents", terms: ["Santa Claus", "reindeer", "sleigh", "elf", "present", "stocking", "card"] },
    { id: "adjectives", title: "Adjectives", terms: ["cosy", "bright", "shiny", "snowy", "cold", "delicious", "magical", "happy"] },
    { id: "what-we-do", title: "What We Do", terms: ["decorate the tree", "wrap presents", "sing carols", "make a snowman", "give presents", "get presents", "celebrate", "make a wish"] },
    { id: "holidays", title: "Holidays", terms: ["Merry Christmas!", "Happy New Year!", "Christmas Eve", "New Year's Eve", "at Christmas", "on Christmas Day"] },
    { id: "phrases", title: "Useful Phrases", terms: ["On Christmas Eve my family…", "We decorate the tree with…", "There is a … under our tree.", "I want a … for Christmas.", "My favourite part is…", "I feel happy because…"] },
  ],
  gameIds: ["drag-match", "quiz", "alias"],
  grammarTopic: "Polite questions · At Christmas / On Christmas Day",
  slides: { theme: "christmas" },
  scenario: {
    warmup: { flashcards: true },
    song: LAST_CHRISTMAS,
    moreSongs: LISTENING_SONGS,
    explain: { grammar: true },
    speaking: {
      questions: [
        "What do you want for Christmas?",
        "Would you like a candy cane?",
        "What colour are the decorations on your tree?",
        "Can I have a present, please?",
        "What do you eat at Christmas?",
        "Who do you celebrate Christmas with?",
      ],
      dialogue: {
        situation: "Різдвяний ярмарок. Один із вас продає прикраси, інший шукає подарунок для мами.",
        roles: [
          { title: "Продавець 🎄", task: "Привітайся, запропонуй дві речі, назви ціну, подякуй." },
          { title: "Покупець 🎁", task: "Скажи, кому шукаєш подарунок, обери річ, спитай ціну, заплати." },
        ],
        phrases: [
          "Merry Christmas! Can I help you?",
          "I want a present for my…",
          "Would you like a … or a …?",
          "Can I have the …, please?",
          "How much is it?",
          "It's … pounds.",
          "Here you are.",
          "Thank you! Merry Christmas!",
        ],
        lines: [
          { speaker: "Tom", text: "Hello! Merry Christmas! Can I help you?" },
          { speaker: "Anna", text: "Hi! I want a present for my mum." },
          { speaker: "Tom", text: "Would you like a star or a red bauble?" },
          { speaker: "Anna", text: "Can I have the star, please? How much is it?" },
          { speaker: "Tom", text: "It's five pounds." },
          { speaker: "Anna", text: "Great! Here you are. Thank you!" },
          { speaker: "Tom", text: "Thank you! Merry Christmas!" },
        ],
      },
    },
    exitTask: "Name three Christmas words.",
    homeworkReview: [
      {
        student: "Матвій",
        praise: "On Christmas Eve, at Christmas, go caroling — супер! 👏",
        mistakes: [
          { wrong: "got presents", right: "get presents", note: "щороку → теперішній час" },
          { wrong: "at Saint Nicholas day", right: "on Saint Nicholas Day", note: "конкретний день → on" },
          { wrong: "Cristmas", right: "Christmas", note: "не губимо h, пишемо з великої" },
          { wrong: "my family cook", right: "my family cooks", note: "family = it → +s" },
          { wrong: "we making a snowman", right: "we make a snowman", note: "звичка → Present Simple" },
        ],
      },
      {
        student: "Олексій",
        praise: "My mom cooks — з -s, молодець! 👏",
        mistakes: [
          { wrong: "decoreate · decoorations · ligths · oer", right: "decorate · decorations · lights · our", note: "правопис" },
          { wrong: "decorate Christmas tree", right: "decorate the Christmas tree", note: "потрібне the" },
          { wrong: "treewithdecorations", right: "tree with decorations", note: "пробіли між словами" },
          { wrong: "drink cacao", right: "drink cocoa", note: "напій — cocoa" },
          { wrong: "go to the church · carroling", right: "go to church · caroling", note: "на службу — без the; одне r" },
        ],
      },
    ],
  },
});

export const christmasLesson = (groupId: string): Lesson => ({
  ...christmasLessonContent(groupId),
  id: "ready-christmas",
  createdAt: new Date().toISOString(),
});
