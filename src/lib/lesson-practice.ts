import {
  sentenceWords,
  type ChooseItem,
  type LessonGrammarPractice,
  type MistakeItem,
} from "./grammar-bank";
import type { LessonDraft } from "./backend/assistant-types";

/*
  The lesson's own grammar sentences as plain text the teacher can edit, one per line:
    Обери форму:     She ___ a book now. | is reading | reads | are reading
    Збери речення:   Tom is playing football now.
    Знайди помилку:  She are reading a comic. | are | is
  Lines that don't fit the format are skipped, so a typo never breaks a game.
*/

export const BLANK = "___";
const SEPARATOR = "|";
const MAX_WRONG = 3;

const parts = (line: string) =>
  line
    .split(SEPARATOR)
    .map((part) => part.trim())
    .filter(Boolean);

const lines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const bare = (word: string) =>
  word.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "").toLowerCase();

/** A "choose" item is playable when the gap is there and the right form is not among the wrong ones. */
export const cleanChoose = (item: ChooseItem): ChooseItem | null => {
  const sentence = item.sentence.trim();
  const answer = item.answer.trim();
  const wrong = [
    ...new Set(
      item.wrong
        .map((form) => form.trim())
        .filter((form) => form && form.toLowerCase() !== answer.toLowerCase()),
    ),
  ].slice(0, MAX_WRONG);
  if (!sentence.includes(BLANK) || !answer || wrong.length === 0) return null;
  return { sentence, answer, wrong };
};

/** Finds the wrong word by text; returns null when it isn't one word of the sentence. */
export const mistakeFromWord = (
  sentence: string,
  wrongWord: string,
  fix: string,
): MistakeItem | null => {
  const target = bare(wrongWord);
  const cleanFix = fix.trim();
  if (!target || !cleanFix || target === bare(cleanFix)) return null;
  const wrongIndex = sentenceWords(sentence.trim()).findIndex(
    (word) => bare(word) === target,
  );
  return wrongIndex < 0
    ? null
    : { sentence: sentence.trim(), wrongIndex, fix: cleanFix };
};

/** Word order needs at least three tiles to be a game. */
export const cleanOrder = (sentence: string) => {
  const trimmed = sentence.trim();
  return sentenceWords(trimmed).length >= 3 && !trimmed.includes(BLANK)
    ? trimmed
    : null;
};

const present = <T>(item: T | null): item is T => item !== null;

export type PracticeText = {
  title: string;
  rule: string;
  choose: string;
  order: string;
  mistakes: string;
};

export const practiceToText = (
  practice: LessonGrammarPractice | undefined,
): PracticeText => ({
  title: practice?.title ?? "",
  rule: practice?.rule ?? "",
  choose: (practice?.choose ?? [])
    .map((item) => [item.sentence, item.answer, ...item.wrong].join(" | "))
    .join("\n"),
  order: (practice?.order ?? []).join("\n"),
  mistakes: (practice?.mistakes ?? [])
    .map(
      (item) =>
        `${item.sentence} | ${sentenceWords(item.sentence)[item.wrongIndex] ?? ""} | ${item.fix}`,
    )
    .join("\n"),
});

/** Adds one set of sentences after another; lines that are already there don't repeat. */
export const joinPractice = (
  first: PracticeText,
  second: PracticeText,
): PracticeText => {
  const join = (a: string, b: string) =>
    [...new Set([...lines(a), ...lines(b)])].join("\n");
  return {
    title: first.title || second.title,
    rule: first.rule || second.rule,
    choose: join(first.choose, second.choose),
    order: join(first.order, second.order),
    mistakes: join(first.mistakes, second.mistakes),
  };
};

/** Back from the edited text; undefined when nothing playable is left. */
export const practiceFromText = (
  text: PracticeText,
  examples?: string[],
): LessonGrammarPractice | undefined => {
  const choose = lines(text.choose)
    .map((line) => {
      const [sentence = "", answer = "", ...wrong] = parts(line);
      return cleanChoose({ sentence, answer, wrong });
    })
    .filter(present);
  const order = lines(text.order).map(cleanOrder).filter(present);
  const mistakes = lines(text.mistakes)
    .map((line) => {
      const [sentence = "", wrongWord = "", fix = ""] = parts(line);
      return mistakeFromWord(sentence, wrongWord, fix);
    })
    .filter(present);
  if (choose.length + order.length + mistakes.length === 0) return undefined;
  return {
    title: text.title.trim() || "Речення уроку",
    rule: text.rule.trim() || undefined,
    examples: examples?.length ? examples : undefined,
    choose,
    order,
    mistakes,
  };
};

/** How many lines of each kind will really play; shown under the editor. */
export const countPlayable = (text: PracticeText) => {
  const practice = practiceFromText(text);
  return {
    choose: practice?.choose.length ?? 0,
    order: practice?.order.length ?? 0,
    mistakes: practice?.mistakes.length ?? 0,
    skipped:
      lines(text.choose).length +
      lines(text.order).length +
      lines(text.mistakes).length -
      ((practice?.choose.length ?? 0) +
        (practice?.order.length ?? 0) +
        (practice?.mistakes.length ?? 0)),
  };
};

/** The AI's sentences, with the ones a game can't play dropped. */
export const practiceFromDraft = (
  draft: LessonDraft,
  title: string,
): LessonGrammarPractice => ({
  title,
  rule: draft.grammar.rule.trim() || undefined,
  examples: draft.grammar.examples.map((line) => line.trim()).filter(Boolean),
  choose: draft.choose.map(cleanChoose).filter(present),
  order: draft.order.map(cleanOrder).filter(present),
  mistakes: draft.mistakes
    .map((item) => mistakeFromWord(item.sentence, item.wrongWord, item.fix))
    .filter(present),
});
