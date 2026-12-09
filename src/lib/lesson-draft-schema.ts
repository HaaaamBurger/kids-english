import { z } from "zod";
import { PLAYABLE_GAME_IDS, type GameId } from "./catalog/games";
import { LEVELS } from "./catalog/levels";
import { GRAMMAR_TOPICS } from "./grammar-bank";

/*
  "Скласти з ШІ": what the form sends and what the AI returns.
  The draft only fills the normal lesson form; the teacher checks it and saves herself.
  Optional things are empty strings or lists: structured output wants every field present.
*/

export const NO_SYSTEM_GRAMMAR = "none";

const [firstGameId, ...otherGameIds] = PLAYABLE_GAME_IDS;
const GameIdSchema = z.enum([
  firstGameId ?? "quiz",
  ...otherGameIds,
] as [GameId, ...GameId[]]);

export const LessonDraftSchema = z.object({
  words: z.array(z.object({ term: z.string(), translation: z.string() })),
  grammar: z.object({
    /** One of the system's topics, or "none" when the lesson's grammar isn't among them. */
    systemTopicId: z.enum([
      NO_SYSTEM_GRAMMAR,
      ...GRAMMAR_TOPICS.map((topic) => topic.id),
    ]),
    title: z.string(),
    rule: z.string(),
    examples: z.array(z.string()),
  }),
  choose: z.array(
    z.object({
      sentence: z.string(),
      answer: z.string(),
      wrong: z.array(z.string()),
    }),
  ),
  order: z.array(z.string()),
  mistakes: z.array(
    z.object({ sentence: z.string(), wrongWord: z.string(), fix: z.string() }),
  ),
  speakingQuestions: z.array(z.string()),
  exitTask: z.string(),
  gameIds: z.array(GameIdSchema),
});

export type LessonDraft = z.infer<typeof LessonDraftSchema>;

export const LessonDraftRequestSchema = z.object({
  kind: z.enum(["lesson", "homework"]),
  /** "book": a unit (and lesson 1.2…) of the group's book; "own": the teacher's own topic. */
  source: z.enum(["book", "own"]),
  topic: z.string().trim().min(1).max(160),
  /** What the children don't know yet or mix up, in the teacher's words. */
  focus: z.string().trim().max(400),
  level: z.enum(LEVELS),
  /** Words already in the unit or the form: the AI reuses them instead of inventing new ones. */
  words: z.array(z.string().max(120)).max(80),
  grammar: z.array(z.string().max(120)).max(6),
});

export type LessonDraftRequest = z.infer<typeof LessonDraftRequestSchema>;

/** Rough price of one draft, shown next to the button: Haiku 5.5 at $0.10 / $0.50 per million tokens. */
export const DRAFT_PRICE_NOTE = "≈ 0,3 цента (близько 15 коп.) за один виклик";

const INPUT_USD_PER_TOKEN = 0.1 / 1_000_000;
const OUTPUT_USD_PER_TOKEN = 0.5 / 1_000_000;

export const draftCostUsd = (usage: { input: number; output: number }) =>
  usage.input * INPUT_USD_PER_TOKEN + usage.output * OUTPUT_USD_PER_TOKEN;
