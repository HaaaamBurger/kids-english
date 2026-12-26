import type { Level } from "./catalog/levels";
import { matchesAnswer } from "./video-quiz";

/*
  Worksheets the teacher makes herself (Canva, Word…) and uploads as pictures.
  On top of each page she puts fields where children write or choose.
  The library keeps the pages in the backend's file storage (photo-store.ts); when a worksheet goes
  into a lesson, the lesson gets its own copy with the pictures inside, so children's devices can show it.
*/

export type WorksheetFieldKind = "write" | "choice" | "open" | "listen";

export const FIELD_KINDS: Record<WorksheetFieldKind, { title: string; icon: string }> = {
  write: { title: "Впиши слово", icon: "✏️" },
  choice: { title: "Вибери відповідь", icon: "🔘" },
  open: { title: "Відповідь на питання", icon: "💬" },
  listen: { title: "Послухай", icon: "🔊" },
};

/** Position and size are shares of the page (0–100), so the field stays in place on any screen. */
export type WorksheetField = {
  id: string;
  kind: WorksheetFieldKind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** write: right answer, several allowed with "/": "is/'s". Empty — the teacher checks it herself. */
  answer?: string;
  /** choice: the options and which one is right. */
  options?: string[];
  correct?: number;
  /** The worksheet's own number for it, "2.4" (exercise 2, line 4); otherwise fields are counted 1, 2, 3… */
  label?: string;
  /** write, choice: shown to the child beside a wrong answer. */
  why?: string;
  /** listen: what the device reads aloud. */
  text?: string;
};

export type WorksheetPage = {
  id: string;
  /** Library: key in the photo storage. */
  photoId?: string;
  /** Lesson copy: the picture itself; catalog: its address in /public. */
  dataUrl?: string;
  width: number;
  height: number;
  fields: WorksheetField[];
};

export const WORKSHEET_SECTIONS = {
  grammar: "Граматика",
  words: "Слова",
  listening: "Аудіювання",
  reading: "Читання",
  writing: "Письмо",
} as const;

export type WorksheetSection = keyof typeof WORKSHEET_SECTIONS;

export const isWorksheetSection = (value: string): value is WorksheetSection =>
  value in WORKSHEET_SECTIONS;

export type Worksheet = {
  id: string;
  title: string;
  /** What it is about, for search: "Food, There is / There are". */
  topic: string;
  /** For the teacher: what is inside and what the app checks. */
  description?: string;
  section?: WorksheetSection;
  level?: Level;
  pages: WorksheetPage[];
  createdAt: string;
  updatedAt: string;
};

/** A worksheet inside a lesson: pages carry their pictures. */
export type LessonWorksheet = Omit<Worksheet, "createdAt" | "updatedAt">;

/** What a child wrote: answers by field id; correct/total count only the fields with a known answer. */
export type WorksheetResult = {
  worksheetId: string;
  title: string;
  answers: Record<string, string>;
  correct: number;
  total: number;
};

export const allFields = (sheet: { pages: WorksheetPage[] }) =>
  sheet.pages.flatMap((page) => page.fields);

/** Fields with a known answer; open questions and listening spots are not scored. */
export const isScored = (field: WorksheetField) =>
  (field.kind === "write" && Boolean(field.answer?.trim())) ||
  (field.kind === "choice" && field.options?.[field.correct ?? -1] !== undefined);

export const isFieldRight = (field: WorksheetField, given: string) => {
  if (field.kind === "write") return matchesAnswer(given, field.answer ?? "");
  if (field.kind === "choice")
    return given !== "" && Number(given) === field.correct;
  return true;
};

export const scoreWorksheet = (
  sheet: LessonWorksheet,
  answers: Record<string, string>,
): WorksheetResult => {
  const scored = allFields(sheet).filter(isScored);
  return {
    worksheetId: sheet.id,
    title: sheet.title,
    answers,
    correct: scored.filter((field) => isFieldRight(field, answers[field.id] ?? "")).length,
    total: scored.length,
  };
};

export type WorksheetFilter = { query: string; section: string; level: string };

/** Worksheets and videos are found the same way: by title, topic, section and level. */
export const matchesSearch = (
  sheet: Pick<Worksheet, "title" | "topic" | "section" | "level">,
  { query, section, level }: WorksheetFilter,
) => {
  if (section && sheet.section !== section) return false;
  if (level && sheet.level !== level) return false;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = `${sheet.title} ${sheet.topic}`.toLowerCase();
  return words.every((word) => haystack.includes(word));
};

export const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Where the "take it to a lesson" choice waits while the lesson form opens. */
export const WORKSHEET_QUERY = "worksheet";

/** The lesson's own copy: each page gets its picture from the photo storage. */
export const toLessonWorksheet = async (
  sheet: Worksheet,
  loadPhoto: (id: string) => Promise<Blob | undefined>,
): Promise<LessonWorksheet> => ({
  id: sheet.id,
  title: sheet.title,
  topic: sheet.topic,
  section: sheet.section,
  level: sheet.level,
  pages: await Promise.all(
    sheet.pages.map(async ({ photoId, ...page }) => {
      const blob = photoId ? await loadPhoto(photoId) : undefined;
      return { ...page, dataUrl: blob ? await blobToDataUrl(blob) : page.dataUrl };
    }),
  ),
});
