import { GRAMMAR_TEMPLATES } from "./catalog/grammar-templates";
import {
  unitGrammars,
  type GrammarBlock,
  type Lesson,
  type LessonScenario,
  type TeacherState,
} from "./teacher-store";

export type ScenarioStageId =
  | "warmup"
  | "explain"
  | "games"
  | "speaking"
  | "exit";

export const SCENARIO_STAGES: {
  id: ScenarioStageId;
  title: string;
  emoji: string;
}[] = [
  { id: "warmup", title: "Розминка", emoji: "🎵" },
  { id: "explain", title: "Пояснення", emoji: "💡" },
  { id: "games", title: "Ігри", emoji: "🎮" },
  { id: "speaking", title: "Говоріння", emoji: "🗣️" },
  { id: "exit", title: "Вихідне завдання", emoji: "🚪" },
];

const MAX_PAGE = 999;
const MAX_PAGES_SHOWN = 30;

/** "24, 26-27" → [24, 26, 27]. Unreadable parts are skipped, the order is kept, repeats dropped. */
export const parseBookPages = (text: string | undefined): number[] => {
  if (!text) return [];
  const pages: number[] = [];
  for (const part of text.split(/[,;\s]+/)) {
    const range = part.match(/^(\d+)(?:[-–](\d+))?$/);
    if (!range) continue;
    const from = Number(range[1]);
    const to = range[2] ? Number(range[2]) : from;
    if (from < 1 || to < from || to > MAX_PAGE) continue;
    for (let page = from; page <= to; page += 1) {
      if (!pages.includes(page)) pages.push(page);
    }
  }
  return pages.slice(0, MAX_PAGES_SHOWN);
};

const isStageOn = (
  id: ScenarioStageId,
  scenario: LessonScenario,
  lesson: Lesson,
): boolean => {
  switch (id) {
    case "warmup":
      return Boolean(scenario.warmup?.flashcards || scenario.warmup?.link);
    case "explain":
      return Boolean(
        (scenario.explain?.grammar && lesson.grammarTopic) ||
          parseBookPages(scenario.explain?.bookPages).length > 0,
      );
    case "games":
      return lesson.gameIds.length > 0;
    case "speaking":
      return (scenario.speaking?.questions.length ?? 0) > 0;
    case "exit":
      return Boolean(scenario.exitTask?.trim());
  }
};

/** The stages this lesson actually has, in class order. Empty when the lesson has no scenario. */
export const lessonStages = (lesson: Lesson): ScenarioStageId[] => {
  const scenario = lesson.scenario;
  if (lesson.kind !== "lesson" || !scenario) return [];
  const stages = SCENARIO_STAGES.map((stage) => stage.id).filter((id) =>
    isStageOn(id, scenario, lesson),
  );
  // Games alone is the old "show the games" mode: no stage bar needed.
  return stages.length === 1 && stages[0] === "games" ? [] : stages;
};

const sameTitle = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/**
  The grammar cards for the explanation screen, one per topic of the lesson.
  The unit's own card comes first, then the teacher's saved types, then the ready-made ones.
*/
export const lessonGrammarCards = (
  lesson: Lesson,
  state: Pick<TeacherState, "units" | "grammarTemplates">,
): GrammarBlock[] => {
  const titles = (lesson.grammarTopic ?? "")
    .split("·")
    .map((title) => title.trim())
    .filter(Boolean);
  const unitBlocks = lesson.unitId ? unitGrammars(state.units[lesson.unitId]) : [];
  return titles.flatMap((title) => {
    const found =
      unitBlocks.find((block) => sameTitle(block.title, title)) ??
      state.grammarTemplates.find((block) => sameTitle(block.title, title)) ??
      GRAMMAR_TEMPLATES.find((block) => sameTitle(block.title, title));
    if (found) return [found];
    // A topic the AI or the teacher wrote for this lesson brings its own short rule.
    const practice = lesson.grammarPractice;
    return practice && sameTitle(practice.title, title)
      ? [{ title, rule: practice.rule ?? "", examples: practice.examples ?? [] }]
      : [{ title, rule: "", examples: [] }];
  });
};
