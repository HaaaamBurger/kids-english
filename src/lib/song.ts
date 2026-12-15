import { z } from "zod";

/*
  «Пісня»: the class listens to a song and takes it apart. The teacher pastes the lyrics herself
  (we never store or ship lyrics of our own); the AI translates every word and phrase in the song's
  context and marks slang (gonna, wanna, ain't…) with a short note. On the screen a word shows its
  translation on hover and opens a card on click.
*/

export const SONG_LYRICS_MAX_LENGTH = 4000;
export const SONG_TITLE_MAX_LENGTH = 120;
/** The most useful words shown as chips beside the lyrics. */
export const SONG_KEY_WORDS_MAX = 16;
/** A phrase in the glossary is at most this many words: "let it go", "all I want". */
const PHRASE_MAX_WORDS = 4;

export const SongWordSchema = z.object({
  /** As it is written in the lyrics, lower case: "gonna", "snowflake", "let it go". */
  term: z.string(),
  /** Short Ukrainian translation in the song's context. */
  translation: z.string(),
  /** Slang, a short form or an idiom: "gonna" = "going to". Explained in the note. */
  isSlang: z.boolean(),
  /** One short line in Ukrainian for slang and idioms; "" when nothing to add. */
  note: z.string(),
  /** One of the song's most useful words for the class. */
  isKey: z.boolean(),
});

export type SongWord = z.infer<typeof SongWordSchema>;

export const SongWordsSchema = z.object({ words: z.array(SongWordSchema) });

export const SongWordsRequestSchema = z.object({
  title: z.string().trim().max(SONG_TITLE_MAX_LENGTH).optional(),
  lyrics: z.string().trim().min(1).max(SONG_LYRICS_MAX_LENGTH),
});

export type SongWordsRequest = z.infer<typeof SongWordsRequestSchema>;

export type LessonSong = {
  title: string;
  /** YouTube link to play the song on the screen; optional. */
  url?: string;
  /** The video's owner doesn't let it play on other sites (official music videos): open it on YouTube instead. */
  opensOnYouTube?: boolean;
  lyrics: string;
  words: SongWord[];
};

/** Lower case, curly apostrophes made straight, punctuation around the word dropped. */
export const normalizeTerm = (text: string) =>
  text
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "")
    .trim();

export type LyricPiece =
  | { kind: "text"; text: string }
  | { kind: "word"; text: string; word: SongWord };

const WORD_OR_GAP = /([\p{L}\p{N}'‘’-]+)/gu;

/**
 * One line of the lyrics cut into clickable words and plain text between them. Phrases from the
 * glossary win over single words ("let it go" before "let"), the longest first.
 */
export const splitLyricLine = (line: string, glossary: Map<string, SongWord>): LyricPiece[] => {
  const parts = line.split(WORD_OR_GAP);
  const pieces: LyricPiece[] = [];
  let index = 0;

  while (index < parts.length) {
    const part = parts[index] ?? "";
    if (index % 2 === 0) {
      if (part) pieces.push({ kind: "text", text: part });
      index += 1;
      continue;
    }
    const match = longestPhraseAt(parts, index, glossary);
    if (match) {
      pieces.push({ kind: "word", text: match.text, word: match.word });
      index = match.nextIndex;
      continue;
    }
    pieces.push({ kind: "text", text: part });
    index += 1;
  }

  return pieces;
};

/** Words sit at odd indexes of `parts`; the separators between them must be plain spaces. */
const longestPhraseAt = (parts: string[], start: number, glossary: Map<string, SongWord>) => {
  for (let size = PHRASE_MAX_WORDS; size >= 1; size -= 1) {
    const end = start + (size - 1) * 2;
    if (end >= parts.length) continue;
    const slice = parts.slice(start, end + 1);
    const isOneRun = slice.every((part, offset) => offset % 2 === 0 || /^ +$/.test(part));
    if (!isOneRun) continue;
    const text = slice.join("");
    const word = glossary.get(normalizeTerm(text));
    if (word) return { text, word, nextIndex: end + 1 };
  }
  return null;
};

export const glossaryOf = (words: SongWord[]) =>
  new Map(words.map((word) => [normalizeTerm(word.term), word]));

export const keyWordsOf = (words: SongWord[]) =>
  words.filter((word) => word.isKey && !word.isSlang).slice(0, SONG_KEY_WORDS_MAX);

export const slangWordsOf = (words: SongWord[]) => words.filter((word) => word.isSlang);

/** Lyrics as lines; blank lines between verses are kept as verse breaks. */
export const lyricLines = (lyrics: string) => lyrics.replace(/\r\n?/g, "\n").split("\n");
