import { needsLessonWords, type GameId } from "@/lib/catalog/games";
import type { Lesson, UnitSection, WordGroup } from "@/lib/teacher-store";
import { parseLessonWords, type LessonWord } from "@/lib/word-progress";

/** Words that are in no topic yet. Never stored: it is whatever the topics leave out. */
export const OTHER_GROUP_ID = "other";
export const OTHER_GROUP_TITLE = "Інші слова";

/** A game needs at least this many words; a smaller topic falls back to all the lesson's words. */
const MIN_GROUP_WORDS = 2;

export type LessonWordGroup = {
  id: string;
  title: string;
  words: LessonWord[];
};

type GroupedLesson = Pick<Lesson, "words" | "wordGroups">;

/** Topics are matched by the English part of a word, whatever its case or spaces. */
export const termKey = (term: string) => term.trim().toLowerCase();

/** The term of a "term — translation" line. */
export const termOfLine = (line: string) => line.split("—")[0]?.trim() ?? line;

/**
 * The lesson's words by topic, in the teacher's order, then "Інші слова" for the rest.
 * Empty when the lesson has no topics: it is one list, as before.
 */
export const groupLessonWords = (lesson: GroupedLesson): LessonWordGroup[] => {
  const groups = lesson.wordGroups ?? [];
  if (groups.length === 0) return [];
  const words = parseLessonWords(lesson);
  const placed = new Set<string>();
  const sorted = groups.map((group) => {
    const keys = new Set(group.terms.map(termKey));
    const own = words.filter(
      (word) => keys.has(termKey(word.term)) && !placed.has(termKey(word.term)),
    );
    own.forEach((word) => placed.add(termKey(word.term)));
    return { id: group.id, title: group.title, words: own };
  });
  const rest = words.filter((word) => !placed.has(termKey(word.term)));
  return [
    ...sorted.filter((group) => group.words.length > 0),
    ...(rest.length > 0
      ? [{ id: OTHER_GROUP_ID, title: OTHER_GROUP_TITLE, words: rest }]
      : []),
  ];
};

/** Topics with enough words for a game: what the class screen offers to pick. */
export const playableWordGroups = (lesson: GroupedLesson) =>
  groupLessonWords(lesson).filter(
    (group) => group.words.length >= MIN_GROUP_WORDS,
  );

/** The topic with this id, if it still has enough words to play. */
export const findWordGroup = (lesson: GroupedLesson, groupId?: string) =>
  groupId
    ? groupLessonWords(lesson).find(
        (group) =>
          group.id === groupId && group.words.length >= MIN_GROUP_WORDS,
      )
    : undefined;

/** Words of one topic; all the lesson's words when there is no such topic (or it is too small). */
export const lessonWordsFor = (
  lesson: GroupedLesson,
  groupId?: string,
): LessonWord[] =>
  findWordGroup(lesson, groupId)?.words ?? parseLessonWords(lesson);

/** The topic a game of the lesson plays, if the teacher picked one. */
export const gameWordGroup = (
  lesson: GroupedLesson & Pick<Lesson, "gameSettings">,
  gameId: GameId,
) => findWordGroup(lesson, lesson.gameSettings?.[gameId]?.wordGroupId);

/** Games that play the lesson's words (the grammar games play sentences instead). */
const WORD_CATEGORIES = new Set(["words", "listening", "movement"]);
export const playsWords = (game: { id?: GameId; category: string }) =>
  WORD_CATEGORIES.has(game.category) && (!game.id || needsLessonWords(game.id));

export const newWordGroupId = () =>
  `wg-${Math.random().toString(36).slice(2, 10)}`;

/** Topics from the unit's lessons in the book (1.1, 1.2…): each section with words is a topic. */
export const groupsFromSections = (
  sections: UnitSection[],
  lines: string[],
): WordGroup[] => {
  const present = new Set(lines.map((line) => termKey(termOfLine(line))));
  const taken = new Set<string>();
  return sections.flatMap((section) => {
    const terms = section.words.filter((term) => {
      const key = termKey(term);
      if (!present.has(key) || taken.has(key)) return false;
      taken.add(key);
      return true;
    });
    if (terms.length === 0) return [];
    return [
      {
        id: `section-${section.id}`,
        title: `${section.code} ${section.title}`.trim(),
        terms,
      },
    ];
  });
};

/** Keeps only topics and terms that still match the lesson's words, without empty topics. */
export const cleanWordGroups = (
  groups: WordGroup[],
  lines: string[],
): WordGroup[] | undefined => {
  const present = new Set(lines.map((line) => termKey(termOfLine(line))));
  const taken = new Set<string>();
  const cleaned = groups
    .map((group) => ({
      ...group,
      title: group.title.trim() || "Тема",
      terms: group.terms.filter((term) => {
        const key = termKey(term);
        if (!present.has(key) || taken.has(key)) return false;
        taken.add(key);
        return true;
      }),
    }))
    .filter((group) => group.terms.length > 0);
  return cleaned.length > 0 ? cleaned : undefined;
};

/** Puts the terms into the topic with this title (made if missing) and takes them out of every other topic. */
export const addToWordGroup = (
  groups: WordGroup[],
  title: string,
  terms: string[],
): WordGroup[] => {
  const keys = new Set(terms.map(termKey));
  const target =
    groups.find((group) => termKey(group.title) === termKey(title)) ??
    ({ id: newWordGroupId(), title, terms: [] } satisfies WordGroup);
  const others = groups
    .filter((group) => group.id !== target.id)
    .map((group) => ({
      ...group,
      terms: group.terms.filter((term) => !keys.has(termKey(term))),
    }));
  const kept = target.terms.filter((term) => !keys.has(termKey(term)));
  const updated = { ...target, terms: [...kept, ...terms] };
  return groups.some((group) => group.id === target.id)
    ? groups.map((group) =>
        group.id === target.id
          ? updated
          : (others.find((item) => item.id === group.id) ?? group),
      )
    : [...others, updated];
};
