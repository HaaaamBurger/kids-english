/*
  Free English dictionary (dictionaryapi.dev, no key). Used for two things:
  - spelling: an unknown word is most likely misspelled;
  - a simple example sentence for the word.
  Only the English word itself is sent; nothing about the teacher or children.
*/

export type WordLookup =
  | { status: "found"; partOfSpeech?: string; example?: string }
  | { status: "not-found" }
  | { status: "error" };

const TIMEOUT_MS = 5000;
const MAX_EXAMPLE_WORDS = 10;
const cache = new Map<string, WordLookup>();

type ApiEntry = {
  meanings?: { partOfSpeech?: string; definitions?: { example?: string }[] }[];
};

/** A short, child-friendly example from the dictionary, if it has one that uses the word. */
const pickExample = (entries: ApiEntry[], word: string) => {
  for (const entry of entries) {
    for (const meaning of entry.meanings ?? []) {
      for (const definition of meaning.definitions ?? []) {
        const example = definition.example?.trim();
        if (!example) continue;
        const short = example.split(/\s+/).length <= MAX_EXAMPLE_WORDS;
        if (short && example.toLowerCase().includes(word.toLowerCase()))
          return example;
      }
    }
  }
  return undefined;
};

export const lookupWord = async (term: string): Promise<WordLookup> => {
  const word = term.trim().toLowerCase();
  // Phrases and sentences aren't dictionary entries; don't flag them as typos.
  if (!word || /\s/.test(word)) return { status: "error" };
  const cached = cache.get(word);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
      {
        signal: controller.signal,
      },
    );
    if (response.status === 404) {
      const result: WordLookup = { status: "not-found" };
      cache.set(word, result);
      return result;
    }
    if (!response.ok) return { status: "error" };
    const entries = (await response.json()) as ApiEntry[];
    const result: WordLookup = {
      status: "found",
      partOfSpeech: entries[0]?.meanings?.[0]?.partOfSpeech,
      example: pickExample(entries, word),
    };
    cache.set(word, result);
    return result;
  } catch {
    return { status: "error" };
  } finally {
    window.clearTimeout(timer);
  }
};

const startsWithVowelSound = (word: string) => /^[aeiou]/i.test(word);

/** Simple sentence a 4th-grader can read, by part of speech. The teacher can edit it. */
export const templateExample = (term: string, partOfSpeech?: string) => {
  const word = term.trim();
  switch (partOfSpeech) {
    case "noun":
      return `This is ${startsWithVowelSound(word) ? "an" : "a"} ${word}.`;
    case "verb":
      return `I like to ${word}.`;
    case "adjective":
      return `It is very ${word}.`;
    default:
      return undefined;
  }
};
