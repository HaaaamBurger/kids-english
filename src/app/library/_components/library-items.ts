import {
  GRAMMAR_TEMPLATES,
  type GrammarTemplate,
} from "@/lib/catalog/grammar-templates";
import { READY_LESSONS, lessonCover } from "@/lib/catalog/ready-lessons";
import { CATALOG_WORKSHEETS } from "@/lib/catalog/worksheets";
import { lessonAllWords } from "@/lib/group-dictionary";
import type { DictionaryWord } from "@/lib/teacher-store";
import type { FoundVideo } from "@/lib/videos";
import type { Worksheet } from "@/lib/worksheets";

/*
  Everything the Library shows, as one list: our ready lessons, their word sets,
  grammar topics, ready worksheets and videos. All of it is general English,
  made by us or shared videos; nothing comes from a teacher's book.
*/

export type LibraryKind = "lesson" | "worksheet" | "video" | "words" | "grammar";

export type LibraryItem =
  | {
      kind: "lesson";
      id: string;
      title: string;
      cover?: string;
      readyId: string;
      wordCount: number;
      grammar?: string;
      search: string;
    }
  | { kind: "worksheet"; id: string; sheet: Worksheet; search: string }
  | { kind: "video"; id: string; video: FoundVideo; search: string }
  | {
      kind: "words";
      id: string;
      title: string;
      lessonTitle: string;
      cover?: string;
      words: DictionaryWord[];
      search: string;
    }
  | { kind: "grammar"; id: string; template: GrammarTemplate; search: string };

export const KIND_LABELS: Record<LibraryKind, string> = {
  lesson: "Уроки",
  worksheet: "Воркшіти",
  video: "Відео",
  words: "Словники",
  grammar: "Граматика",
};

/** The set with every word of a ready lesson: it goes into the dictionary as one folder named after the lesson. */
export const ALL_LESSON_WORDS_TITLE = "Усі слова уроку";

const toWord = (line: string): DictionaryWord => {
  const [term = line, translation = ""] = line.split("—").map((part) => part.trim());
  return { term, translation };
};

const lower = (...parts: (string | undefined)[]) =>
  parts.filter(Boolean).join(" ").toLowerCase();

const readyItems = (): LibraryItem[] =>
  READY_LESSONS.flatMap((ready) => {
    const lesson = ready.build("");
    const words = lesson.words.map(toWord);
    const byTerm = new Map(words.map((word) => [word.term, word]));
    const cover = lessonCover(lesson);
    const sets: LibraryItem[] = (lesson.wordGroups ?? []).map((group) => ({
      kind: "words",
      id: `${ready.id}-${group.id}`,
      title: group.title,
      lessonTitle: ready.title,
      cover,
      words: group.terms.map((term) => byTerm.get(term) ?? { term, translation: "" }),
      search: lower(ready.title, group.title, ...group.terms),
    }));
    // The whole lesson as one set too: the poster's words and the songs', to give the children in one go.
    const allWords = lessonAllWords(lesson);
    const allSet: LibraryItem = {
      kind: "words",
      id: `${ready.id}-all`,
      title: ALL_LESSON_WORDS_TITLE,
      lessonTitle: ready.title,
      cover,
      words: allWords,
      search: lower(ready.title, "усі слова", ...allWords.map((word) => word.term)),
    };
    const lessonItem: LibraryItem = {
      kind: "lesson",
      id: `lesson-${ready.id}`,
      title: ready.title,
      cover,
      readyId: ready.id,
      wordCount: words.length,
      grammar: lesson.grammarTopic,
      search: lower(ready.title, lesson.grammarTopic, ...lesson.words),
    };
    return [lessonItem, allSet, ...sets];
  });

const grammarItems = (): LibraryItem[] =>
  GRAMMAR_TEMPLATES.filter((template) => template.id !== "custom").map((template) => ({
    kind: "grammar",
    id: `grammar-${template.id}`,
    template,
    search: lower(template.title, template.group, template.rule, ...template.signalWords),
  }));

const worksheetItems = (): LibraryItem[] =>
  CATALOG_WORKSHEETS.map((sheet) => ({
    kind: "worksheet",
    id: `sheet-${sheet.id}`,
    sheet,
    search: lower(sheet.title, sheet.topic, sheet.description, sheet.level),
  }));

const videoItems = (videos: FoundVideo[]): LibraryItem[] =>
  videos.map((video) => ({
    kind: "video",
    id: `video-${video.id}`,
    video,
    search: lower(video.title, video.topic, video.level),
  }));

export const libraryItems = (videos: FoundVideo[]): LibraryItem[] => [
  ...readyItems(),
  ...grammarItems(),
  ...worksheetItems(),
  ...videoItems(videos),
];

/** General topics: the ready lessons we have, then the ones we plan (shown greyed). */
export const GENERAL_TOPICS = READY_LESSONS.map((ready) => ready.title);
export const PLANNED_TOPICS = ["Animals", "Food", "School", "Family", "Toys"];

export const GRAMMAR_TOPIC_TITLES = GRAMMAR_TEMPLATES.filter(
  (template) => template.id !== "custom",
).map((template) => template.title);
