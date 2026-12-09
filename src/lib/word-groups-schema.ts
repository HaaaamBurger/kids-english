import { z } from "zod";

/*
  «Розкласти за темами з ШІ»: the form sends the lesson's words, the AI sorts them into topics.
  Only the words go out (English with the Ukrainian translation), nothing about the children.
*/

export const WordGroupsRequestSchema = z.object({
  words: z.array(z.string().trim().min(1).max(120)).min(2).max(200),
});

export type WordGroupsRequest = z.infer<typeof WordGroupsRequestSchema>;

export const WordGroupsSchema = z.object({
  groups: z.array(z.object({ title: z.string(), terms: z.array(z.string()) })),
});

export type WordGroupsDraft = z.infer<typeof WordGroupsSchema>;

/** Rough price shown next to the button: Haiku 5.5 at $0.10 / $0.50 per million tokens. */
export const WORD_GROUPS_PRICE_NOTE = "≈ 0,1 цента за один виклик";
