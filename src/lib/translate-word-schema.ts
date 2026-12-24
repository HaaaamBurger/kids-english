import { z } from "zod";

/*
  «Переклад від ШІ» in the group's dictionary: one English word (and the folder's name as a hint
  for its meaning) goes out, a short Ukrainian translation comes back. The teacher checks it.
*/

export const TranslateWordRequestSchema = z.object({
  word: z.string().trim().min(1).max(80),
  /** The folder's name, e.g. "Jobs": tells "pilot" the job from "pilot" the TV show. */
  topic: z.string().trim().max(60).optional(),
});

export type TranslateWordRequest = z.infer<typeof TranslateWordRequestSchema>;

export const TranslateWordSchema = z.object({ translation: z.string() });

/** Rough price shown under the field: Haiku 5.5, a few hundred tokens per word. */
export const TRANSLATE_PRICE_NOTE = "менше 0,01 цента за слово";
