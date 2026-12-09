import { z } from "zod";

/*
  What the AI returns after reading book pages: the same shape the text import produces,
  so both go through one preview and one "Заповнити юніти" step.
  Optional things are empty strings: structured output wants every field present.
*/

export const ScannedBookSchema = z.object({
  units: z.array(
    z.object({
      number: z.number().int(),
      topic: z.string(),
      sections: z.array(
        z.object({
          code: z.string(),
          title: z.string(),
          grammar: z.string(),
        }),
      ),
      words: z.array(
        z.object({
          term: z.string(),
          translation: z.string(),
          section: z.string(),
        }),
      ),
    }),
  ),
});

export type ScannedBook = z.infer<typeof ScannedBookSchema>;

/** At most this many pages per scan: keeps the answer complete and the price small. */
export const MAX_SCAN_PAGES = 30;
