"use client";

import { backendRequest } from "./backend-client";
import type {
  BookScanResult,
  LessonDraftRequest,
  LessonDraftResult,
  MishelkaChatRequest,
  MishelkaReply,
  SongGlossary,
  SongWordsRequest,
  TranslateWordRequest,
  WordGroupsRequest,
  WordGroupsResult,
  WordTranslation,
} from "./assistant-types";

/*
  The teacher's AI helpers live on the backend, which holds the AI key. Nothing is stored there:
  the input goes to the AI once and the answer comes back.
*/

export const ASSISTANT_PATHS = {
  bookScan: "/assistant/book-scan",
  lessonDraft: "/assistant/lesson-draft",
  mishelkaChat: "/assistant/mishelka-chat",
  songWords: "/assistant/song-words",
  translateWord: "/assistant/translate-word",
  wordGroups: "/assistant/word-groups",
} as const;

const BOOK_PAGES_PART = "file";
const PAGE_COUNT_FIELD = "pages";
const BOOK_PAGES_FILE_NAME = "pages.pdf";
const PDF_TYPE = "application/pdf";

/** The pages already cut out of the book in the browser, sent as one PDF file. */
export const scanBookPages = (pdf: Uint8Array, pages: number) => {
  const form = new FormData();
  form.append(BOOK_PAGES_PART, new Blob([pdf.slice()], { type: PDF_TYPE }), BOOK_PAGES_FILE_NAME);
  form.append(PAGE_COUNT_FIELD, String(pages));
  return backendRequest<BookScanResult>(ASSISTANT_PATHS.bookScan, "POST", form);
};

export const draftLesson = (request: LessonDraftRequest) =>
  backendRequest<LessonDraftResult>(ASSISTANT_PATHS.lessonDraft, "POST", request);

export const askMishelka = (request: MishelkaChatRequest) =>
  backendRequest<MishelkaReply>(ASSISTANT_PATHS.mishelkaChat, "POST", request);

export const buildSongGlossary = (request: SongWordsRequest) =>
  backendRequest<SongGlossary>(ASSISTANT_PATHS.songWords, "POST", request);

export const translateWord = (request: TranslateWordRequest) =>
  backendRequest<WordTranslation>(ASSISTANT_PATHS.translateWord, "POST", request);

export const groupWordsByTopic = (request: WordGroupsRequest) =>
  backendRequest<WordGroupsResult>(ASSISTANT_PATHS.wordGroups, "POST", request);
