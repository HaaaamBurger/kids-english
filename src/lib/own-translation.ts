import type { TeacherState } from "@/lib/teacher-store";
import { termKey } from "@/lib/word-groups";
import { parseLessonWords } from "@/lib/word-progress";

/*
  A translation the teacher already wrote herself: in a group's dictionary, a unit of «Мої книги»
  (words and phrases) or a lesson. Found on her device, free and instant; the AI is asked only
  when the word is new to her.
*/

export type OwnTranslation = { translation: string; source: string };

type Sources = Pick<TeacherState, "dictionaries" | "units" | "lessons">;

const candidates = function* (
  state: Sources,
): Generator<{ term: string; translation: string; source: string }> {
  for (const dictionary of Object.values(state.dictionaries)) {
    for (const folder of dictionary.folders) {
      for (const word of folder.words)
        yield { ...word, source: `зі словника, папка «${folder.title}»` };
    }
  }
  for (const unit of Object.values(state.units)) {
    const source = unit.topic ? `з юніту «${unit.topic}»` : "з юніту книги";
    for (const item of unit.vocabulary) yield { ...item, source };
    for (const phrase of unit.phrases ?? [])
      yield {
        term: phrase.english,
        translation: phrase.ukrainian,
        source,
      };
  }
  // Newer lessons last in the list are the teacher's latest wording; look at them first.
  for (const lesson of state.lessons.toReversed()) {
    const source = lesson.topic ? `з уроку «${lesson.topic}»` : "з уроку";
    for (const word of parseLessonWords(lesson)) yield { ...word, source };
  }
};

/** The teacher's own translation of the word, or null when she has never translated it. */
export const findOwnTranslation = (
  state: Sources,
  term: string,
): OwnTranslation | null => {
  const key = termKey(term);
  if (!key) return null;
  for (const item of candidates(state)) {
    const translation = item.translation.trim();
    if (translation && termKey(item.term) === key)
      return { translation, source: item.source };
  }
  return null;
};
