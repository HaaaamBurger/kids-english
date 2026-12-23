"use client";

import { BackendError } from "@/lib/backend/backend-client";
import {
  downloadWordPhotoThumbnail,
  LOOKUP_ERROR_CODES,
  searchWordPhotos,
  wordPhotoThumbnailSrc,
  type WordPhotoResponse,
} from "@/lib/backend/lookup-api";
import type { WordPhotoOption } from "@/lib/word-image";

/*
  "Підібрати фото" for a word card. The backend asks Openverse (a free library of openly licensed
  photos) and returns a few safe options; the teacher picks one and its small copy is kept.
  Children's devices never call this.
*/

const UNKNOWN_CREATOR = "автор не вказаний";
const PUBLIC_DOMAIN_LABEL = "Суспільне надбання";
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;

export const WORD_PHOTO_MESSAGES = {
  teacherOnly: "Це може лише вчителька. Увійдіть у кабінет ще раз.",
  invalidWord: "Напишіть англійське слово, до якого шукати фото.",
  tooManySearches: "Забагато пошуків. Спробуйте за кілька хвилин.",
  tooManyRequests: "Забагато запитів. Спробуйте за кілька хвилин.",
  dailyLimit:
    "Сьогоднішній ліміт пошуку фото вичерпано. Завтра знову можна, а своє фото можна завантажити вже зараз.",
  libraryDown: "Бібліотека фото зараз не відповідає. Спробуйте ще раз або завантажте своє фото.",
  searchFailed: "Не вдалося знайти фото.",
  photoUnavailable: "Не вдалося завантажити це фото. Оберіть інше.",
  noConnection: "Немає зв’язку з сервером. Спробуйте ще раз.",
} as const;

/** "CC0", "Суспільне надбання", "CC BY-SA 4.0"… */
const licenseLabel = ({ license, licenseVersion }: WordPhotoResponse) => {
  if (license === "cc0") return "CC0";
  if (license === "pdm") return PUBLIC_DOMAIN_LABEL;
  return `CC ${license.toUpperCase()}${licenseVersion ? ` ${licenseVersion}` : ""}`;
};

const toOption = (photo: WordPhotoResponse): WordPhotoOption => ({
  id: photo.id,
  thumbnailUrl: wordPhotoThumbnailSrc(photo.id),
  title: photo.title,
  creator: photo.creator ?? UNKNOWN_CREATOR,
  license: licenseLabel(photo),
  licenseUrl: photo.licenseUrl,
  pageUrl: photo.pageUrl,
  sourceName: photo.sourceName,
});

export const findWordPhotos = async (term: string) => (await searchWordPhotos(term)).map(toOption);

export const downloadWordPhoto = (option: WordPhotoOption) => downloadWordPhotoThumbnail(option.id);

const isSignedOut = (error: BackendError) =>
  error.status === HTTP_UNAUTHORIZED || error.status === HTTP_FORBIDDEN;

const SEARCH_ERROR_TEXTS: Record<string, string> = {
  [LOOKUP_ERROR_CODES.invalidQuery]: WORD_PHOTO_MESSAGES.invalidWord,
  [LOOKUP_ERROR_CODES.tooManyRequests]: WORD_PHOTO_MESSAGES.tooManySearches,
  [LOOKUP_ERROR_CODES.dailyLimitReached]: WORD_PHOTO_MESSAGES.dailyLimit,
  [LOOKUP_ERROR_CODES.upstreamFailed]: WORD_PHOTO_MESSAGES.libraryDown,
};

const DOWNLOAD_ERROR_TEXTS: Record<string, string> = {
  [LOOKUP_ERROR_CODES.tooManyRequests]: WORD_PHOTO_MESSAGES.tooManyRequests,
};

const errorText = (error: unknown, texts: Record<string, string>, fallback: string) => {
  if (!(error instanceof BackendError)) return WORD_PHOTO_MESSAGES.noConnection;
  if (isSignedOut(error)) return WORD_PHOTO_MESSAGES.teacherOnly;
  return texts[error.code] ?? fallback;
};

export const searchErrorText = (error: unknown) =>
  errorText(error, SEARCH_ERROR_TEXTS, WORD_PHOTO_MESSAGES.searchFailed);

export const downloadErrorText = (error: unknown) =>
  errorText(error, DOWNLOAD_ERROR_TEXTS, WORD_PHOTO_MESSAGES.photoUnavailable);
