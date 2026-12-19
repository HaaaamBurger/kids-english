import type { GrammarTable, GrammarUse } from "@/lib/teacher-store";
import { SENTENCE_PACKS } from "./grammar-more-sentences";
import { VERB_PACKS } from "./grammar-more-verbs";
import type { GrammarGroup, GrammarPack } from "./grammar-pack";

/*
  Ready-made grammar types. Choosing one fills the explanation, when we use it,
  signal words, the structure table and examples; the teacher then edits anything.
  These are general English grammar, not content from any textbook.
*/

export type GrammarTemplate = {
  id: string;
  group: GrammarGroup;
  title: string;
  rule: string;
  uses: GrammarUse[];
  signalWords: string[];
  /** How it's built: forms, positive / negative / question. A teacher's own topic may have none. */
  table?: GrammarTable;
  examples: string[];
};

const toTemplate = ({
  id,
  group,
  title,
  rule,
  uses,
  signalWords,
  table,
  examples,
}: GrammarPack): GrammarTemplate => ({
  id,
  group,
  title,
  rule,
  uses,
  signalWords,
  table,
  examples,
});

export const GRAMMAR_TEMPLATES: GrammarTemplate[] = [
  {
    id: "present-simple",
    group: "Часи",
    title: "Present Simple",
    rule: "Говоримо про те, що буває регулярно або завжди правда. З he / she / it до дієслова додаємо -s.",
    uses: [
      { label: "Звички й рутина", example: "I get up at 7 o'clock." },
      { label: "Факти", example: "Cats like fish." },
      { label: "Розклад", example: "School starts at 8:30." },
      { label: "Що подобається", example: "I like pizza." },
    ],
    signalWords: [
      "always",
      "usually",
      "often",
      "sometimes",
      "never",
      "every day",
      "on Mondays",
    ],
    table: {
      columns: ["", "+", "−", "?"],
      rows: [
        ["I / you / we / they", "I play", "I don't play", "Do I play?"],
        ["he / she / it", "She plays", "She doesn't play", "Does she play?"],
      ],
    },
    examples: [
      "I play football on Saturdays.",
      "She doesn't like milk.",
      "Do you live in a flat?",
    ],
  },
  {
    id: "present-continuous",
    group: "Часи",
    title: "Present Continuous",
    rule: "Те, що відбувається саме зараз. am / is / are + дієслово з -ing.",
    uses: [
      { label: "Дія саме зараз", example: "I'm reading a book now." },
      { label: "Що відбувається навколо", example: "Look! It's raining." },
      {
        label: "Щось тимчасове",
        example: "We're learning about animals this week.",
      },
    ],
    signalWords: [
      "now",
      "right now",
      "at the moment",
      "Look!",
      "Listen!",
      "today",
      "this week",
    ],
    table: {
      columns: ["", "+", "−", "?"],
      rows: [
        ["I", "I am reading", "I'm not reading", "Am I reading?"],
        [
          "he / she / it",
          "He is running",
          "He isn't running",
          "Is he running?",
        ],
        [
          "you / we / they",
          "They are playing",
          "They aren't playing",
          "Are they playing?",
        ],
      ],
    },
    examples: [
      "I'm reading a book now.",
      "Look! The dog is running.",
      "Are they playing football?",
    ],
  },
  {
    id: "past-simple",
    group: "Часи",
    title: "Past Simple",
    rule: "Те, що вже сталося й закінчилося. Правильні дієслова + -ed, неправильні запам’ятовуємо.",
    uses: [
      { label: "Подія в минулому", example: "I played football yesterday." },
      {
        label: "Кілька подій одна за одною",
        example: "I got up, washed and had breakfast.",
      },
      {
        label: "Історії й казки",
        example: "Once upon a time, a cat lived in a castle.",
      },
    ],
    signalWords: [
      "yesterday",
      "last week",
      "last year",
      "ago",
      "in 2020",
      "when I was small",
    ],
    table: {
      columns: ["Дієслово", "Минулий час", "Тип"],
      rows: [
        ["play", "played", "правильне"],
        ["watch", "watched", "правильне"],
        ["go", "went", "неправильне"],
        ["have", "had", "неправильне"],
      ],
    },
    examples: [
      "I played football yesterday.",
      "We went to the park.",
      "Did you watch TV?",
    ],
  },
  {
    id: "simple-vs-continuous",
    group: "Часи",
    title: "Present Simple vs Present Continuous",
    rule: "Present Simple — що буває завжди чи регулярно. Present Continuous — що відбувається саме зараз.",
    uses: [
      {
        label: "Завжди / регулярно → Simple",
        example: "I usually walk to school.",
      },
      { label: "Саме зараз → Continuous", example: "Today I'm going by bus." },
      { label: "Факт → Simple", example: "Penguins live in cold places." },
      {
        label: "Зараз на картинці → Continuous",
        example: "Look! The penguin is swimming.",
      },
    ],
    signalWords: [
      "usually",
      "every day",
      "always",
      "now",
      "at the moment",
      "today",
      "Look!",
    ],
    table: {
      columns: ["", "Present Simple", "Present Continuous"],
      rows: [
        ["Коли", "завжди, регулярно, факти", "зараз, тимчасово"],
        ["Будова", "I play / she plays", "I am playing / she is playing"],
        ["Заперечення", "I don't play", "I'm not playing"],
        ["Питання", "Do you play?", "Are you playing?"],
        ["Підказки", "usually, every day", "now, at the moment"],
      ],
    },
    examples: [
      "I usually play football on Sundays.",
      "Today I'm playing tennis.",
      "She doesn't watch TV in the morning.",
      "Are you reading now?",
    ],
  },
  {
    id: "be-going-to",
    group: "Часи",
    title: "Be going to",
    rule: "Плани й наміри на майбутнє, а ще те, що точно станеться, бо вже видно. am / is / are + going to + дієслово.",
    uses: [
      { label: "Плани", example: "I'm going to visit my grandma on Saturday." },
      { label: "Намір", example: "We're going to learn new words." },
      {
        label: "Видно, що станеться",
        example: "Look at the clouds! It's going to rain.",
      },
    ],
    signalWords: [
      "tomorrow",
      "next week",
      "on Saturday",
      "this summer",
      "tonight",
      "Look!",
    ],
    table: {
      columns: ["", "+", "−", "?"],
      rows: [
        [
          "I",
          "I'm going to play",
          "I'm not going to play",
          "Am I going to play?",
        ],
        [
          "he / she / it",
          "She's going to play",
          "She isn't going to play",
          "Is she going to play?",
        ],
        [
          "you / we / they",
          "They're going to play",
          "They aren't going to play",
          "Are they going to play?",
        ],
      ],
    },
    examples: [
      "I'm going to visit my grandma.",
      "It's going to rain.",
      "Are you going to play football tomorrow?",
    ],
  },
  {
    id: "there-is-are",
    group: "Речення",
    title: "There is / There are",
    rule: "Кажемо, що щось є в якомусь місці. There is — коли одна річ, There are — коли багато.",
    uses: [
      {
        label: "Описати кімнату чи місце",
        example: "There is a bed in my room.",
      },
      {
        label: "Сказати, скільки чогось",
        example: "There are three cats in the garden.",
      },
      {
        label: "Запитати, чи щось є",
        example: "Is there a park near your house?",
      },
    ],
    signalWords: ["a / an", "some", "any", "two", "three", "many"],
    table: {
      columns: ["", "+", "−", "?"],
      rows: [
        [
          "одна річ",
          "There is a sofa.",
          "There isn't a sofa.",
          "Is there a sofa?",
        ],
        [
          "багато",
          "There are two beds.",
          "There aren't any beds.",
          "Are there any beds?",
        ],
      ],
    },
    examples: [
      "There is a sofa in the living room.",
      "There are two beds in my bedroom.",
      "Is there a garden?",
    ],
  },
  {
    id: "have-got",
    group: "Дієслова",
    title: "Have got / Has got",
    rule: "Кажемо, що в когось є: речі, родичі, тварини, зовнішність. З he / she / it — has got.",
    uses: [
      { label: "Речі", example: "I've got a new bike." },
      {
        label: "Родина й тварини",
        example: "She's got two brothers and a cat.",
      },
      { label: "Зовнішність", example: "He's got blue eyes." },
    ],
    signalWords: ["I've got", "she's got", "haven't got", "hasn't got"],
    table: {
      columns: ["", "+", "−", "?"],
      rows: [
        [
          "I / you / we / they",
          "I have got a cat.",
          "I haven't got a cat.",
          "Have you got a cat?",
        ],
        [
          "he / she / it",
          "She has got a bike.",
          "She hasn't got a bike.",
          "Has she got a bike?",
        ],
      ],
    },
    examples: [
      "I've got a brother.",
      "He hasn't got a dog.",
      "Have you got a pen?",
    ],
  },
  {
    id: "polite-questions",
    group: "Речення",
    title: "Polite questions",
    rule: "Просимо і пропонуємо ввічливо. Can I have…? і Could you…? — попросити, Would you like…? — запропонувати. Не забуваємо please і thank you!",
    uses: [
      {
        label: "Попросити щось для себе",
        example: "Can I have a candy cane, please?",
      },
      {
        label: "Попросити когось допомогти",
        example: "Could you help me, please?",
      },
      {
        label: "Запропонувати щось",
        example: "Would you like a present?",
      },
      {
        label: "Ввічливо відповісти",
        example: "Yes, please! / No, thank you.",
      },
    ],
    signalWords: [
      "please",
      "thank you",
      "Can I…?",
      "Could you…?",
      "Would you like…?",
      "May I…?",
    ],
    table: {
      columns: ["", "Питання", "Так", "Ні"],
      rows: [
        ["попросити", "Can I have a star, please?", "Yes, sure!", "Sorry, no."],
        [
          "попросити про допомогу",
          "Could you help me, please?",
          "Of course!",
          "Sorry, I can't.",
        ],
        [
          "запропонувати",
          "Would you like a cookie?",
          "Yes, please!",
          "No, thank you.",
        ],
      ],
    },
    examples: [
      "Can I have a present, please?",
      "Would you like a candy cane?",
      "Could you help me, please?",
    ],
  },
  {
    id: "christmas-at-on",
    group: "Речення",
    title: "At Christmas / On Christmas Day",
    rule: "Усе свято, різдвяні дні разом — at Christmas. Один конкретний день чи вечір — on: on Christmas Day, on Christmas Eve, on New Year's Eve. А місяць — in December.",
    uses: [
      {
        label: "Свято загалом, усі різдвяні дні",
        example: "We eat cookies at Christmas.",
      },
      {
        label: "Сам день Різдва",
        example: "We open presents on Christmas Day.",
      },
      {
        label: "Святвечір чи переддень Нового року",
        example: "On Christmas Eve my family sings carols.",
      },
      {
        label: "Ранок чи вечір саме цього дня — теж on",
        example: "On Christmas morning I find my stocking.",
      },
    ],
    signalWords: [
      "at Christmas",
      "at New Year",
      "on Christmas Day",
      "on Christmas Eve",
      "on New Year's Eve",
      "in December",
    ],
    table: {
      columns: ["", "Коли", "Приклад"],
      rows: [
        ["at", "свято загалом", "I get presents at Christmas."],
        ["on", "конкретний день", "We decorate the tree on Christmas Eve."],
        [
          "on",
          "ранок чи вечір того дня",
          "On Christmas morning we open presents.",
        ],
        ["in", "місяць", "We have snow in December."],
      ],
    },
    examples: [
      "What do you eat at Christmas?",
      "On Christmas Eve my family has dinner together.",
      "We watch fireworks on New Year's Eve.",
    ],
  },
  {
    id: "can",
    group: "Дієслова",
    title: "Can / Can't",
    rule: "Що хтось уміє чи може. Після can дієслово без змін і без -s.",
    uses: [
      { label: "Уміння", example: "I can swim." },
      { label: "Дозвіл", example: "Can I go out?" },
      { label: "Прохання", example: "Can you help me, please?" },
    ],
    signalWords: ["well", "very well", "a little", "not at all"],
    table: {
      columns: ["", "+", "−", "?"],
      rows: [["усі особи", "I can swim.", "I can't swim.", "Can you swim?"]],
    },
    examples: [
      "I can ride a bike.",
      "My cat can't swim.",
      "Can you play the piano?",
    ],
  },
  {
    id: "comparatives",
    group: "Прикметники",
    title: "Comparatives and superlatives",
    rule: "Порівнюємо двоє (-er / more … than) і обираємо найкращого в групі (the -est / the most).",
    uses: [
      { label: "Порівняти двох", example: "A cat is smaller than a dog." },
      {
        label: "Найкращий у групі",
        example: "This is the tallest tree in the park.",
      },
    ],
    signalWords: ["than", "the", "of all", "in the class", "in the world"],
    table: {
      columns: [
        "Прикметник",
        "Вищий ступінь",
        "Найвищий ступінь",
        "Як утворюється",
      ],
      rows: [
        ["tall", "taller", "the tallest", "короткий + -er / -est"],
        ["happy", "happier", "the happiest", "-y → -ier / -iest"],
        ["big", "bigger", "the biggest", "подвоюємо приголосну"],
        [
          "beautiful",
          "more beautiful",
          "the most beautiful",
          "довгий: more / the most",
        ],
        ["good", "better", "the best", "виняток"],
      ],
    },
    examples: [
      "My brother is taller than me.",
      "This is the best day ever!",
      "Maths is more difficult than art.",
    ],
  },
  {
    id: "possessive-adjectives",
    group: "Іменники й займенники",
    title: "Possessive adjectives",
    rule: "Кажемо, чиє щось. Ставимо перед іменником: my, your, his, her, its, our, their.",
    uses: [
      { label: "Моє / твоє", example: "This is my bag." },
      { label: "Його / її", example: "Her name is Anna." },
      { label: "Наше / їхнє", example: "Their dog is funny." },
    ],
    signalWords: ["Whose?", "my", "your", "his", "her", "our", "their"],
    table: {
      columns: ["Особа", "Чиє", "Приклад"],
      rows: [
        ["I", "my", "my bag"],
        ["you", "your", "your book"],
        ["he", "his", "his dog"],
        ["she", "her", "her bike"],
        ["we", "our", "our house"],
        ["they", "their", "their car"],
      ],
    },
    examples: [
      "This is my bedroom.",
      "Her cat is black.",
      "Their house is big.",
    ],
  },
  {
    id: "prefixes",
    group: "Будова слова",
    title: "Prefixes",
    rule: "Префікс додаємо на початок слова, і його значення змінюється.",
    uses: [
      { label: "Протилежне значення", example: "happy → unhappy" },
      { label: "Зробити знову", example: "write → rewrite" },
      { label: "Не подобається / не згоден", example: "like → dislike" },
    ],
    signalWords: ["un-", "re-", "dis-"],
    table: {
      columns: ["Префікс", "Значення", "Приклади"],
      rows: [
        ["un-", "не-", "happy → unhappy, kind → unkind"],
        ["re-", "знову", "do → redo, write → rewrite"],
        ["dis-", "не- / протилежне", "like → dislike, agree → disagree"],
      ],
    },
    examples: [
      "I'm unhappy today.",
      "Please rewrite the sentence.",
      "I dislike broccoli.",
    ],
  },
  {
    id: "plural-nouns",
    group: "Іменники й займенники",
    title: "Plural nouns",
    rule: "Кажемо про багато речей. Зазвичай + -s, після s, sh, ch, x — + -es, є винятки.",
    uses: [
      { label: "Більшість слів", example: "a cat → two cats" },
      { label: "Після s, sh, ch, x", example: "a box → three boxes" },
      { label: "Винятки", example: "a child → children" },
    ],
    signalWords: ["two", "many", "some", "a lot of"],
    table: {
      columns: ["Однина", "Множина", "Правило"],
      rows: [
        ["cat", "cats", "+ -s"],
        ["box", "boxes", "+ -es"],
        ["baby", "babies", "-y → -ies"],
        ["child", "children", "виняток"],
      ],
    },
    examples: [
      "I've got two cats.",
      "There are three boxes.",
      "The children are in the garden.",
    ],
  },
  {
    id: "prepositions-place",
    group: "Інше",
    title: "Prepositions of place",
    rule: "Кажемо, де щось знаходиться.",
    uses: [
      { label: "Всередині / на", example: "The cat is in the box." },
      { label: "Поруч", example: "The lamp is next to the bed." },
      { label: "Під / за", example: "The ball is under the chair." },
    ],
    signalWords: ["Where is…?", "Where are…?"],
    table: {
      columns: ["Прийменник", "Значення", "Приклад"],
      rows: [
        ["in", "в", "in the box"],
        ["on", "на", "on the table"],
        ["under", "під", "under the bed"],
        ["next to", "поруч", "next to the sofa"],
        ["behind", "позаду", "behind the door"],
      ],
    },
    examples: [
      "The cat is under the bed.",
      "My bag is on the chair.",
      "The lamp is next to the sofa.",
    ],
  },
  ...VERB_PACKS.map(toTemplate),
  ...SENTENCE_PACKS.map(toTemplate),
  {
    id: "custom",
    group: "Інше",
    title: "Своя тема",
    rule: "",
    uses: [],
    signalWords: [],
    examples: [],
  },
];

export const GRAMMAR_GROUPS: GrammarGroup[] = [
  "Часи",
  "Дієслова",
  "Речення",
  "Прикметники",
  "Іменники й займенники",
  "Будова слова",
  "Інше",
];

export const findGrammarTemplate = (id?: string) =>
  GRAMMAR_TEMPLATES.find((template) => template.id === id);
