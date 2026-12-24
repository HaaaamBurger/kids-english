import type { Level } from "./catalog/levels";
import { youtubeIdOf } from "./video-quiz";
import type { WorksheetSection } from "./worksheets";

/*
  Videos the teacher adds to her library: a link (YouTube or any page) or her own file.
  She may publish one to the shared base, so other teachers find it by topic and level.
  With the database, files go to the public "videos" bucket; without it they stay in this
  browser's photo storage (IndexedDB) and the "base" is this computer only.
*/

export type TeacherVideo = {
  id: string;
  title: string;
  /** What it is about, for search: "Food, There is / There are". */
  topic: string;
  section?: WorksheetSection;
  level?: Level;
  /** A YouTube or other link, or the uploaded file's public address. */
  url?: string;
  /** Without the database: the file's key in this browser's photo storage. */
  fileId?: string;
  /** Set once she agreed to share it. */
  publishedAt?: string;
  createdAt: string;
};

/** A video in the search: hers or another teacher's from the shared base. */
export type FoundVideo = Omit<TeacherVideo, "createdAt"> & { mine: boolean };

/** Supabase's free plan caps one file at 50 MB; longer videos go to YouTube. */
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export const youtubeThumbnail = (url?: string) => {
  const id = url ? youtubeIdOf(url) : null;
  return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null;
};

export const isLink = (text: string) => {
  try {
    const { protocol } = new URL(text.trim());
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
};

/** An uploaded file (our bucket or a direct .mp4 link) plays in the page; other links open in a new tab. */
export const isVideoFile = (url: string) =>
  /\.(mp4|webm|mov)(\?|$)/i.test(url) ||
  url.includes("/storage/v1/object/public/videos/");
