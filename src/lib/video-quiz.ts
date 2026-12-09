/*
  «Дивись і відповідай»: a YouTube video with tasks of three kinds.
  - stop: the video pauses at a moment and asks a question with options;
  - after: questions once the video has ended;
  - gaps: a text (song, dialogue) with missing words the child types while listening.
*/

export type VideoChoiceTask = {
  id: string;
  question: string;
  options: string[];
  /** Index of the right option. */
  answer: number;
  /**
   * Set when the child types the answer instead of choosing: the accepted answers,
   * variants separated by "/" ("is making/'s making"). Options are then unused.
   */
  typed?: string;
};

export type VideoStopTask = VideoChoiceTask & {
  kind: "stop";
  /** Seconds from the start of the video. */
  at: number;
};

export type VideoAfterTask = VideoChoiceTask & { kind: "after" };

export type VideoGapsTask = {
  id: string;
  kind: "gaps";
  /** Missing words go in square brackets: "I [like] apples and [bananas]." */
  text: string;
};

export type VideoTask = VideoStopTask | VideoAfterTask | VideoGapsTask;

export type LessonVideo = {
  url: string;
  tasks: VideoTask[];
  /** Seconds: play only this part of a long video (e.g. one 2-minute episode of a compilation). */
  start?: number;
  end?: number;
};

const YOUTUBE_ID = /^[\w-]{11}$/;

/** youtube.com/watch?v=…, youtu.be/…, /shorts/…, /embed/… → the 11-character video id. */
export const youtubeIdOf = (url: string): string | null => {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^(www|m)\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = parsed.pathname.slice(1).split("/")[0] ?? null;
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id =
        parsed.searchParams.get("v") ??
        parsed.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ??
        null;
    }
    return id && YOUTUBE_ID.test(id) ? id : null;
  } catch {
    return null;
  }
};

/** "1:25" or "85" → 85 seconds; anything else → null. */
export const parseTime = (text: string): number | null => {
  const parts = text.trim().split(":");
  if (parts.length > 3 || parts.some((part) => !/^\d+$/.test(part))) return null;
  return parts.reduce((sum, part) => sum * 60 + Number(part), 0);
};

export const formatTime = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

export type GapPiece = { kind: "text"; text: string } | { kind: "gap"; answer: string };

/** Splits "I [like] apples" into text and gaps. */
export const gapPieces = (text: string): GapPiece[] =>
  text
    .split(/(\[[^\]]*\])/)
    .filter(Boolean)
    .map((piece) =>
      piece.startsWith("[") && piece.endsWith("]")
        ? { kind: "gap", answer: piece.slice(1, -1).trim() }
        : { kind: "text", text: piece },
    );

export const gapCount = (text: string) =>
  gapPieces(text).filter((piece) => piece.kind === "gap" && piece.answer).length;

/** Case, extra spaces and curly apostrophes don't matter; "a/an" accepts either. */
export const matchesAnswer = (given: string, answer: string) => {
  /* "I'm" counts as "I am", capitals and the full stop don't matter. */
  const clean = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[’`]/g, "'")
      .replace(/[.!?]+$/, "")
      .replace(/\bcan't\b|\bcannot\b/g, "can not")
      .replace(/\bwon't\b/g, "will not")
      .replace(/n't\b/g, " not")
      .replace(/'m\b/g, " am")
      .replace(/'re\b/g, " are")
      .replace(/'s\b/g, " is")
      .replace(/'ve\b/g, " have")
      .replace(/'ll\b/g, " will")
      .replace(/\s+/g, " ");
  return answer
    .split("/")
    .map(clean)
    .filter(Boolean)
    .includes(clean(given));
};

/** A task the child can actually do: a question with two or more options or typed answers, or a text with gaps. */
export const isCompleteTask = (task: VideoTask) => {
  if (task.kind === "gaps") return gapCount(task.text) > 0;
  if (task.typed !== undefined)
    return task.question.trim() !== "" && task.typed.split("/").some((item) => item.trim());
  return (
    task.question.trim() !== "" &&
    task.options.filter((option) => option.trim()).length >= 2 &&
    Boolean(task.options[task.answer]?.trim())
  );
};

/** Drops empty options and keeps the right answer pointing at the same option. */
export const cleanTask = (task: VideoTask): VideoTask => {
  if (task.kind === "gaps") return { ...task, text: task.text.trim() };
  if (task.typed !== undefined)
    return {
      ...task,
      question: task.question.trim(),
      typed: task.typed
        .split("/")
        .map((item) => item.trim())
        .filter(Boolean)
        .join("/"),
      options: [],
      answer: 0,
    };
  const right = task.options[task.answer]?.trim() ?? "";
  const options = task.options.map((option) => option.trim()).filter(Boolean);
  return {
    ...task,
    question: task.question.trim(),
    options,
    answer: Math.max(0, options.indexOf(right)),
  };
};
