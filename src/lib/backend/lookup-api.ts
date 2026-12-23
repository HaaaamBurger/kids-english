"use client";

import { backendBlobRequest, backendRequest } from "./backend-client";
import { BACKEND_PREFIX } from "./backend-config";

/*
  Outside lookup services (Openverse photos, the English dictionary, YouTube covers) through the
  app's backend: the browser never calls them itself.
*/

export type YouTubeThumbnailSize = "MEDIUM" | "HIGH";

export const LOOKUP_PATHS = {
  wordPhotos: (query: string) => `/lookup/word-photos?query=${encodeURIComponent(query)}`,
  wordPhotoThumbnail: (photoId: string) => `/lookup/word-photos/${encodeURIComponent(photoId)}/thumbnail`,
  dictionaryWord: (word: string) => `/lookup/dictionary/${encodeURIComponent(word)}`,
  youtubeThumbnail: (videoId: string, size: YouTubeThumbnailSize) =>
    `/lookup/youtube-thumbnails/${encodeURIComponent(videoId)}?size=${size}`,
} as const;

/** Error codes of the lookup endpoints; the backend never renames them. */
export const LOOKUP_ERROR_CODES = {
  invalidQuery: "LOOKUP_INVALID_QUERY",
  tooManyRequests: "LOOKUP_TOO_MANY_REQUESTS",
  dailyLimitReached: "LOOKUP_DAILY_LIMIT_REACHED",
  imageNotFound: "LOOKUP_IMAGE_NOT_FOUND",
  upstreamFailed: "LOOKUP_UPSTREAM_FAILED",
} as const;

/** One photo option; creator and licenseVersion may be missing, license is the code (cc0, pdm, by, by-sa). */
export type WordPhotoResponse = {
  id: string;
  title: string;
  creator: string | null;
  license: string;
  licenseVersion: string | null;
  licenseUrl: string;
  pageUrl: string;
  source: string;
  sourceName: string;
};

type WordPhotosResponse = { options: WordPhotoResponse[] };

export type WordLookupResponse = {
  status: "FOUND" | "NOT_FOUND";
  partOfSpeech: string | null;
  example: string | null;
};

export const searchWordPhotos = async (word: string) =>
  (await backendRequest<WordPhotosResponse>(LOOKUP_PATHS.wordPhotos(word))).options;

export const downloadWordPhotoThumbnail = (photoId: string) =>
  backendBlobRequest(LOOKUP_PATHS.wordPhotoThumbnail(photoId));

export const lookUpDictionaryWord = (word: string) =>
  backendRequest<WordLookupResponse>(LOOKUP_PATHS.dictionaryWord(word));

/** Same-origin addresses for <img>: the browser sends the session cookie itself. */
export const wordPhotoThumbnailSrc = (photoId: string) =>
  `${BACKEND_PREFIX}${LOOKUP_PATHS.wordPhotoThumbnail(photoId)}`;

export const youtubeThumbnailSrc = (videoId: string, size: YouTubeThumbnailSize) =>
  `${BACKEND_PREFIX}${LOOKUP_PATHS.youtubeThumbnail(videoId, size)}`;
