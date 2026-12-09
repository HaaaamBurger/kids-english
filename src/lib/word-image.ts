/*
  A picture for a word card, kept by the English word: "kitchen" has the same photo in every
  unit and lesson. The picture itself lives in this browser's photo storage (IndexedDB),
  shrunk to a small JPEG; localStorage keeps only its key and, for a picked photo, its credits.
  Children's screens never load anything from other websites.
*/

/** Where a picked photo came from: shown under it, as the open licence asks. */
export type WordPhotoCredit = {
  title: string;
  creator: string;
  /** "CC0", "CC BY 2.0"… */
  license: string;
  licenseUrl: string;
  /** The photo's own page, where the teacher can check it. */
  pageUrl: string;
  /** StockSnap, Rawpixel, Wikimedia Commons… */
  sourceName: string;
};

export type WordImage = {
  /** Key in the photo storage (photo-store.ts). */
  photoId: string;
  /** Only for a photo picked from the library; the teacher's own upload has none. */
  credit?: WordPhotoCredit;
};

/** "  Kitchen " and "kitchen" are the same word. */
export const wordImageKey = (term: string) =>
  term.trim().replace(/\s+/g, " ").toLowerCase();

/** One option the photo search returns. */
export type WordPhotoOption = WordPhotoCredit & {
  /** Openverse id: the server fetches the small copy by it. */
  id: string;
  /** Small preview (≈600 px) for choosing. */
  thumbnailUrl: string;
};
