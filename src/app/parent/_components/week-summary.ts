import { GAMES } from "@/lib/catalog/games";
import { plural } from "@/lib/plural";
import { localDay } from "@/lib/student-stats";
import { genitiveName } from "./greeting";
import {
  lastLessonNote,
  nextLesson,
  weekStart,
  type ChildData,
} from "./parent-data";

/*
  «Тиждень Соломії» banner:
    headline — the brightest moment of the week, from the teacher's note, told in general words
               as what the child can do now («Вже сама замовляє їжу англійською»): never her
               quote retold.
    text     — the week in numbers (new words, homework), then the next lesson and its topic.
    chips    — new words, homework done of due, days in a row with a game played.
  Never here: names of the marks and the marks themselves, and general phrases with no fact in
  them («вивчає тему Clothes»).
  We don't know whether the child is a girl or a boy, so our own words use the present tense
  («займається», «замовляє»).
*/

const inWeek = (iso: string, from: string, to: string) => {
  const day = iso.length === 10 ? iso : localDay(new Date(iso));
  return day >= from && day <= to;
};

const isoDate = (iso: string) => new Date(`${iso}T00:00:00`);

/** «У вівторок» for a lesson within the coming week, «15 грудня» further on. */
const ON_WEEKDAY = [
  "У неділю",
  "У понеділок",
  "У вівторок",
  "У середу",
  "У четвер",
  "У п'ятницю",
  "У суботу",
];
const dayMonth = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});
const whenLesson = (iso: string, now: Date) => {
  const date = isoDate(iso);
  const daysAhead = (date.getTime() - now.getTime()) / 86_400_000;
  return daysAhead < 6 ? ON_WEEKDAY[date.getDay()] : dayMonth.format(date);
};

/* ── 1. The event from the teacher's note ── */

// The teacher about herself or to the parents: such a sentence is not the child's event.
const NOT_AN_EVENT =
  /(^|[\s,«(])(я|мене|мені|мною|пишаюся|радію|рада|радий|ви|вам|вас|будь ласка|повторіть|попрацюйте|прошу)(?=$|[\s,.!?…»)])/iu;
// A time phrase the note often opens with; the summary is about the whole week anyway.
const OPENING = /^(сьогодні на уроці|сьогодні|цього разу|на уроці)\s*,?\s*/iu;

// A sentence about what the child did opens with a past-tense verb («написала», «розповів»)
// or an adverb like «вперше»; one opening with a noun («Вимова стала…») is about a skill.
const ACTION_START =
  /^(\p{L}+(ла|ло|ли|в|лася|лося|лися|вся)|вперше|сама|сам|самостійно|першою|першим|нарешті|вже|уже|легко|упевнено|впевнено)$/u;

/*
  The summary does not retell the teacher's sentence: the quote is right below it. It says what
  the child can do now, in general words: «Соломія сама замовила обід у грі «Кафе»: I would like…»
  → «Соломія вже сама замовляє їжу англійською.» The game, the dish and the English phrase stay
  in the quote. The present tense also keeps our words the same for a girl and a boy.
*/

type Topic = { what: string; about: string };

// What a lesson topic is about, to name the object in general words.
const TOPICS: [RegExp, Topic][] = [
  [/food|їж|страв|cafe|кафе/iu, { what: "їжу", about: "про їжу" }],
  [/cloth|одяг/iu, { what: "одяг", about: "про одяг" }],
  [/house|home|дім|будин/iu, { what: "свій дім", about: "про свій дім" }],
  [/animal|pet|твари/iu, { what: "тварин", about: "про тварин" }],
  [/family|сім/iu, { what: "свою сім'ю", about: "про свою сім'ю" }],
  [/colou?r|кольор/iu, { what: "кольори", about: "про кольори" }],
  [/number|числ|рахун/iu, { what: "числа", about: "про числа" }],
  [/weather|погод/iu, { what: "погоду", about: "про погоду" }],
  [/school|школ/iu, { what: "шкільні речі", about: "про школу" }],
  [/toy|іграш/iu, { what: "іграшки", about: "про іграшки" }],
  [/body|тіл/iu, { what: "частини тіла", about: "про себе" }],
  [/winter|зим/iu, { what: "зиму", about: "про зиму" }],
  [
    /hobb|хобі|sport|спорт/iu,
    { what: "свої заняття", about: "про свої заняття" },
  ],
];

// The teacher's past-tense verb → what the child does now, in the present tense.
const SKILLS: [RegExp, (topic: Topic | null) => string][] = [
  [/^замови[лв]/u, () => "замовляє їжу"],
  [
    /^(розпові[лв]|розказа[лв])/u,
    (t) => `розповідає ${t?.about ?? "про себе"}`,
  ],
  [/^описа[лв]/u, (t) => `описує ${t?.what ?? "картинки"}`],
  [/^назва[лв]/u, (t) => `називає ${t?.what ?? "нові слова"}`],
  [/^(написа[лв]|записа[лв])/u, () => "пише речення"],
  [/^(прочита[лв]|чита[лв])/u, () => "читає"],
  [/^відпові[лв]/u, () => "відповідає на запитання"],
  [/^(запита[лв]|спита[лв]|пита[лв])/u, () => "ставить запитання"],
  [/^представи[лв]/u, () => "розповідає про себе"],
  [/^привіта[лв]/u, () => "вітається й прощається"],
  [/^(заспіва[лв]|співа[лв])/u, () => "співає пісні"],
  [/^(порахува[лв]|рахува[лв])/u, () => "рахує"],
  [/^(скла[лв]|побудува[лв])/u, () => "складає речення"],
  [
    /^(вивчи[лв]|запам'ята[лв]|запам’ята[лв])/u,
    () => "запам'ятовує нові слова",
  ],
  [/^(вимови[лв]|промови[лв])/u, () => "вимовляє нові слова"],
  [/^перекла[лв]/u, () => "перекладає"],
  [/^(поговори[лв]|розмовля[лв])/u, () => "веде короткий діалог"],
];

/**
  The first sentence of the teacher's note about what the child did, told as what the child
  can do now: «Сьогодні вперше сама розповіла про свій одяг англійською.» →
  «вже сама розповідає про одяг англійською». Null when no sentence says it.
*/
export const eventFromNote = (text: string, name: string, topic?: string) => {
  const known = topic
    ? (TOPICS.find(([pattern]) => pattern.test(topic))?.[1] ?? null)
    : null;
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?…])\s+(?=[А-ЯІЇЄҐ«])/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  for (const raw of sentences) {
    if (NOT_AN_EVENT.test(raw)) continue;
    const sentence = raw
      .replace(OPENING, "")
      .replace(/^(вона|він)\s+/iu, "")
      .replace(new RegExp(`^${name}\\s+`, "iu"), "");
    // Only the words before the quote or the game: «сама замовила обід у грі «Кафе»: …».
    const head = sentence.split(/[:—–«"]/u)[0].toLowerCase();
    const parts = head.split(/[\s,]+/u).filter(Boolean);
    // A sentence opening with a noun («Вимова стала…») is about a skill, not an event.
    if (!ACTION_START.test(parts[0] ?? "")) continue;
    let skill: string | null = null;
    for (const part of parts) {
      const found = SKILLS.find(([pattern]) => pattern.test(part));
      if (found) {
        skill = found[1](known);
        break;
      }
    }
    if (!skill) continue;
    const alone = parts.includes("самостійно")
      ? "самостійно "
      : parts.includes("сама")
        ? "сама "
        : parts.includes("сам")
          ? "сам "
          : "";
    return `вже ${alone}${skill} англійською`;
  }
  return null;
};

export type WeekSummary = {
  /** The brightest moment, as a headline: «Вже сама описує одяг англійською». */
  headline: string;
  /** The week in numbers, then the next lesson. */
  text: string;
  /** New words from this week's lessons. */
  words: number;
  /** Homework due this week, and how much of it is done. */
  homework: { done: number; total: number };
  /** Days in a row with a game played, up to today (or yesterday). */
  streak: number;
};

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Days in a row, up to `now` or the day before, with at least one game finished. */
const streakOf = (child: ChildData, now: Date) => {
  const days = new Set(
    child.state.completions
      .filter((item) => item.studentId === child.student.id)
      .map((item) => localDay(new Date(item.finishedAt))),
  );
  const day = new Date(now);
  if (!days.has(localDay(day))) day.setDate(day.getDate() - 1);
  let count = 0;
  while (days.has(localDay(day))) {
    count += 1;
    day.setDate(day.getDate() - 1);
  }
  return count;
};

/**
  `lastWeek`: on Monday the summary is about the week that has just ended (`now` is Sunday
  evening then), so it speaks of it in the past: «Минулого тижня…».
*/
export const weekSummary = (
  child: ChildData,
  now: Date,
  lastWeek = false,
): WeekSummary => {
  const thisWeek = lastWeek ? "Минулого тижня" : "Цього тижня";
  const name = child.student.name;
  const monday = weekStart(now);
  const from = localDay(monday);
  const to = localDay(now);
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);

  const { lesson: lastLesson, note } = lastLessonNote(child, now);
  const heldThisWeek =
    lastLesson?.date && inWeek(lastLesson.date, from, to) ? lastLesson : null;
  const weekNote = heldThisWeek ? note : null;
  const firstWeek = inWeek(child.student.joinedAt, from, to);

  // The brightest moment: the teacher's note, else a homework game without a single mistake.
  const perfectGame = child.state.completions
    .filter(
      (item) =>
        item.studentId === child.student.id &&
        inWeek(item.finishedAt, from, to),
    )
    .flatMap((item) => item.results)
    .find((result) => result.total > 0 && result.correct === result.total);
  const perfectTitle = GAMES.find(
    (game) => game.id === perfectGame?.gameId,
  )?.title;

  const event = weekNote?.text
    ? eventFromNote(weekNote.text, name, heldThisWeek?.topic)
    : null;
  const headline = event
    ? sentence(event)
    : perfectTitle
      ? `Гра «${perfectTitle}» — без жодної помилки`
      : firstWeek
        ? "Перший тиждень навчання"
        : heldThisWeek
          ? `Урок «${heldThisWeek.topic}» уже позаду`
          : lastWeek
            ? "Тиждень без уроку"
            : "Урок цього тижня ще попереду";

  // The week in numbers: new words from its lessons, homework due in it.
  const words = new Set(
    child.state.lessons
      .filter(
        (lesson) =>
          lesson.groupId === child.group.id &&
          lesson.kind === "lesson" &&
          lesson.date &&
          inWeek(lesson.date, from, to),
      )
      .flatMap((lesson) => lesson.words ?? []),
  ).size;
  const dueThisWeek = child.homework.filter(
    (lesson) =>
      lesson.dueDate && inWeek(lesson.dueDate, from, localDay(sunday)),
  );
  const done = dueThisWeek.filter((lesson) =>
    child.state.completions.some(
      (item) =>
        item.studentId === child.student.id && item.lessonId === lesson.id,
    ),
  ).length;
  const homework = { done, total: dueThisWeek.length };

  const facts = [
    words > 0 &&
      `${words} ${plural(words, "нове слово", "нові слова", "нових слів")}`,
    homework.total > 0 &&
      (homework.done === homework.total
        ? homework.total === 1
          ? "домашнє зроблене"
          : "всі домашні зроблені"
        : `зроблено ${homework.done} з ${homework.total} домашніх`),
  ].filter(Boolean);
  const numbers = facts.length
    ? `${thisWeek} в ${genitiveName(name)} ${facts.join(", і ")}.`
    : "";

  // What next: always the next lesson or its topic.
  const upcoming = nextLesson(child.group, child.state.lessons, now);
  const plannedTopic = upcoming?.lesson?.topic;
  // A lesson not planned yet goes on with the topic of the last one.
  const nextTopic = plannedTopic ?? lastLesson?.topic;
  const when = upcoming ? whenLesson(upcoming.date, now) : null;
  const next = !when
    ? "Про наступний урок напишемо, щойно вчителька додасть розклад."
    : !nextTopic
      ? `${when} — наступний урок.`
      : nextTopic === lastLesson?.topic
        ? `${when} продовжуємо тему «${nextTopic}».`
        : `${when} починаємо нову тему «${nextTopic}».`;

  return {
    headline,
    text: [numbers, next].filter(Boolean).join(" "),
    words,
    homework,
    streak: streakOf(child, now),
  };
};
