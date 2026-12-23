import { lookUpDictionaryWord, type WordLookupResponse } from "@/lib/backend/lookup-api";

/*
  Free English dictionary (dictionaryapi.dev, asked by the app's backend). Used for two things:
  - spelling: an unknown word is most likely misspelled;
  - a simple example sentence for the word.
  Only the English word itself is sent; nothing about the teacher or children.
*/

export type WordLookup =
  | { status: "found"; partOfSpeech?: string; example?: string }
  | { status: "not-found" }
  | { status: "error" };

const cache = new Map<string, WordLookup>();

const toWordLookup = (response: WordLookupResponse): WordLookup =>
  response.status === "FOUND"
    ? {
        status: "found",
        partOfSpeech: response.partOfSpeech ?? undefined,
        example: response.example ?? undefined,
      }
    : { status: "not-found" };

export const lookupWord = async (term: string): Promise<WordLookup> => {
  const word = term.trim().toLowerCase();
  // Phrases and sentences aren't dictionary entries; don't flag them as typos.
  if (!word || /\s/.test(word)) return { status: "error" };
  const cached = cache.get(word);
  if (cached) return cached;

  try {
    const result = toWordLookup(await lookUpDictionaryWord(word));
    cache.set(word, result);
    return result;
  } catch {
    return { status: "error" };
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
