import { gapPieces } from "./video-quiz";

/*
  «Аудіювання»: children listen to a recording and put the missing words under the pictures.
  The sound is the teacher's own file or link, or the text read by the device's voice, so every
  ready listening works without any audio files.
*/

export type ListeningItem = {
  id: string;
  /** The missing word goes in square brackets: "Tom has a red [kite]." */
  sentence: string;
  emoji?: string;
  /** A small picture kept inside the lesson, so every child's device shows it. */
  picture?: string;
};

export type LessonListening = {
  title: string;
  /** What is said, one phrase per line. "Tom: Hello!" is read in Tom's own voice. */
  script: string;
  /** A direct link to the sound, or the uploaded file's public address. */
  url?: string;
  /** Without the database: the file's key in this browser's storage. */
  fileId?: string;
  items: ListeningItem[];
};

/** A listening the teacher keeps in her own collection. */
export type TeacherListening = LessonListening & { id: string; createdAt: string };

export const MIN_LISTENING_ITEMS = 2;
export const MAX_LISTENING_ITEMS = 8;
export const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
export const AUDIO_ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/ogg,audio/webm";

export const emptyListening = (): LessonListening => ({ title: "", script: "", items: [] });

/** The word that is missing from the sentence, or an empty string. */
export const gapWordOf = (sentence: string) => {
  const gap = gapPieces(sentence).find((piece) => piece.kind === "gap");
  return gap?.kind === "gap" ? gap.answer : "";
};

/** "Tom has a red [kite]." → ["Tom has a red ", "."] */
export const aroundGap = (sentence: string): [string, string] => {
  const start = sentence.indexOf("[");
  const end = sentence.indexOf("]", start);
  if (start < 0 || end < 0) return [sentence, ""];

  return [sentence.slice(0, start), sentence.slice(end + 1)];
};

export const isCompleteListeningItem = (item: ListeningItem) => gapWordOf(item.sentence) !== "";

export const hasSound = (listening: LessonListening) =>
  Boolean(listening.url?.trim() || listening.fileId || listening.script.trim());

export const isPlayableListening = (listening?: LessonListening): listening is LessonListening =>
  Boolean(
    listening &&
      hasSound(listening) &&
      listening.items.filter(isCompleteListeningItem).length >= MIN_LISTENING_ITEMS,
  );

export const cleanListening = (listening: LessonListening): LessonListening => ({
  title: listening.title.trim(),
  script: listening.script.trim(),
  url: listening.url?.trim() || undefined,
  fileId: listening.fileId,
  items: listening.items
    .filter(isCompleteListeningItem)
    .map((item) => ({ ...item, sentence: item.sentence.trim(), emoji: item.emoji?.trim() || undefined })),
});

export type SpokenLine = { speaker: string | null; text: string };

const SPEAKER = /^([A-Z][\w' ]{0,20}):\s+(.+)$/;

export const spokenLines = (script: string): SpokenLine[] =>
  script
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = SPEAKER.exec(line);
      return match?.[1] && match[2]
        ? { speaker: match[1], text: match[2] }
        : { speaker: null, text: line };
    });
