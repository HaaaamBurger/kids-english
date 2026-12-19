import type { GrammarTable, GrammarUse } from "@/lib/teacher-store";

export type GrammarGroup =
  | "Часи"
  | "Дієслова"
  | "Речення"
  | "Прикметники"
  | "Іменники й займенники"
  | "Будова слова"
  | "Інше";

/**
 * One grammar topic in one place: the explanation and the sentences for the games.
 * The templates and the bank both take their parts from here.
 */
export type GrammarPack = {
  id: string;
  group: GrammarGroup;
  title: string;
  match: RegExp;
  /** A narrower topic than one of the older ones ("Past Simple vs…"), so its name is checked first. */
  isSpecific?: boolean;
  rule: string;
  uses: GrammarUse[];
  signalWords: string[];
  table: GrammarTable;
  examples: string[];
  /** Sentence with ___, the right form, then wrong ones. */
  choose: [sentence: string, answer: string, ...wrong: string[]][];
  order: string[];
  /** Sentence, its one wrong word, and what replaces it. */
  mistakes: [sentence: string, wrong: string, fix: string][];
};
