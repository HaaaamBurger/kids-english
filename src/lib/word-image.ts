/*
  A picture for a word card, kept by the English word: "kitchen" has the same photo in every
  unit and lesson. The picture itself lives in the backend's file storage (photo-store.ts),
  shrunk to a small JPEG; the teacher's settings keep only its key and, for a picked photo, its credits.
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

/** Ready pictures shipped with the app (public/words/…): a word gets one when the teacher hasn't given it a photo. */
const BUILT_IN_PICTURE_FOLDER = "/words/";

/** A ready picture's "photo id" is its own address, so every photo slot shows it like a stored photo. */
export const isBuiltInPicture = (photoId: string | undefined) => Boolean(photoId?.startsWith(BUILT_IN_PICTURE_FOLDER));

const CHRISTMAS_PICTURES = [
  "christmas tree",
  "star",
  "lights",
  "decorations",
  "bell",
  "candle",
  "wreath",
  "fireplace",
  "snow",
  "snowman",
  "snowflake",
  "winter",
  "gingerbread man",
  "candy cane",
  "cookies",
  "hot chocolate",
  "santa claus",
  "reindeer",
  "sleigh",
  "elf",
  "present",
  "stocking",
  "card",
  "decorate the tree",
  "wrap presents",
  "sing carols",
  "make a snowman",
  "give presents",
  "get presents",
  "celebrate",
  "make a wish",
  "christmas eve",
  "new year's eve",
];

/** "Christmas tree" → "/words/christmas/christmas-tree.webp". */
const pictureFile = (word: string) => `${word.replace(/'/g, "").replace(/\s+/g, "-")}.webp`;

const BUILT_IN_PICTURES: Record<string, string> = Object.fromEntries(
  CHRISTMAS_PICTURES.map((word) => [word, `${BUILT_IN_PICTURE_FOLDER}christmas/${pictureFile(word)}`]),
);

/** The ready picture of this word, if the app has one. */
export const builtInPicture = (term: string): WordImage | undefined => {
  const src = BUILT_IN_PICTURES[wordImageKey(term)];
  return src ? { photoId: src } : undefined;
};
