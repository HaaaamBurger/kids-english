import type { GroupTopic } from "./teacher-store";
import type { WordLevel, WordProgress } from "./word-progress";

/*
  «Мій словник»: the child's words sorted into the teacher's dictionary folders.
  A folder shows when the teacher gave it to the children or the child has met one of its words;
  words from lessons that sit in no folder go to «Інші слова».
*/

/** "new": in the folder, but the child hasn't played it yet. */
export type KidWordLevel = WordLevel | "new";

export type KidWord = { term: string; translation: string; level: KidWordLevel };

export type KidFolder = { id: string; title: string; words: KidWord[] };

export const OTHER_FOLDER_ID = "other";

/** Best first: the order of the progress bar and the counters. */
export const KID_LEVELS: {
  level: KidWordLevel;
  icon: string;
  title: string;
  bar: string;
  chip: string;
}[] = [
  {
    level: "master",
    icon: "💎",
    title: "Знаю добре",
    bar: "bg-sky-700",
    chip: "border-sky-700/30 bg-sky-100",
  },
  {
    level: "know",
    icon: "⭐",
    title: "Знаю",
    bar: "bg-lime-300",
    chip: "border-lime-700/40 bg-lime-100",
  },
  {
    level: "learning",
    icon: "🌱",
    title: "Підтягнути",
    bar: "bg-peach-700",
    chip: "border-peach-700/30 bg-peach-100",
  },
  {
    level: "new",
    icon: "○",
    title: "Ще не знаю",
    bar: "bg-surface-muted",
    chip: "border-ink/15 bg-surface-card",
  },
];

const key = (term: string) => term.trim().toLowerCase();

export const kidDictionary = (
  topics: GroupTopic[],
  progress: WordProgress[],
): KidFolder[] => {
  const byTerm = new Map(progress.map((word) => [key(word.term), word]));
  const placed = new Set<string>();

  const folders = topics.flatMap((topic) => {
    const words: KidWord[] = topic.words.map((word) => {
      placed.add(key(word.term));
      const met = byTerm.get(key(word.term));
      return {
        term: word.term,
        translation: word.translation || met?.translation || "",
        level: met?.level ?? "new",
      };
    });
    const visible =
      topic.forKids || words.some((word) => word.level !== "new");
    return visible ? [{ id: topic.id, title: topic.title, words }] : [];
  });

  const other = progress
    .filter((word) => !placed.has(key(word.term)))
    .map(({ term, translation, level }) => ({ term, translation, level }));
  return other.length > 0
    ? [...folders, { id: OTHER_FOLDER_ID, title: "Інші слова", words: other }]
    : folders;
};
