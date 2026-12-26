import type { GameId } from "@/lib/catalog/games";
import type { Level } from "@/lib/catalog/levels";
import type { SongWord } from "@/lib/song";

/*
  The backend's AI helpers (/assistant/*): what the screens send and get back.
  Optional things in the AI's answers are empty strings or lists, never missing.
*/

export type TokenUsage = { input: number; output: number };

/** What the AI found on book pages: the same shape the text import produces. */
export type ScannedBook = {
  units: {
    number: number;
    topic: string;
    sections: { code: string; title: string; grammar: string }[];
    words: { term: string; translation: string; section: string }[];
  }[];
};

export type BookScanResult = ScannedBook & { usage: TokenUsage };

export type LessonDraftRequest = {
  kind: "lesson" | "homework";
  /** "book": a unit (and lesson 1.2…) of the group's book; "own": the teacher's own topic. */
  source: "book" | "own";
  topic: string;
  /** What the children don't know yet or mix up, in the teacher's words. */
  focus: string;
  level: Level;
  /** Words already in the unit or the form: the AI reuses them instead of inventing new ones. */
  words: string[];
  grammar: string[];
  /** Anything the teacher pasted to be sorted into the form; empty when the AI should write the lesson itself. */
  material: string;
};

/** The draft only fills the normal lesson form; the teacher checks it and saves herself. */
export type LessonDraft = {
  words: { term: string; translation: string }[];
  grammar: {
    /** One of the system's grammar topics, or "none" when the lesson's grammar isn't among them. */
    systemTopicId: string;
    title: string;
    rule: string;
    examples: string[];
  };
  choose: { sentence: string; answer: string; wrong: string[] }[];
  order: string[];
  mistakes: { sentence: string; wrongWord: string; fix: string }[];
  speakingQuestions: string[];
  exitTask: string;
  gameIds: GameId[];
};

export type LessonDraftResult = { draft: LessonDraft; usage: TokenUsage };

export type MishelkaChatLine = { role: "user" | "assistant"; text: string };

export type MishelkaChatRequest = { messages: MishelkaChatLine[]; today: string };

export type MishelkaReply = { reply: string };

export type SongWordsRequest = { title?: string; lyrics: string };

export type SongGlossary = { words: SongWord[] };

export type TranslateWordRequest = {
  word: string;
  /** The folder's name, e.g. "Jobs": tells "pilot" the job from "pilot" the TV show. */
  topic?: string;
};

export type WordTranslation = { translation: string };

export type WordGroupsRequest = { words: string[] };

export type WordGroupsResult = {
  groups: { title: string; terms: string[] }[];
  usage: TokenUsage;
};
