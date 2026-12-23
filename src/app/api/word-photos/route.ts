import { isTeacherRequest, TEACHER_ONLY_MESSAGE } from "@/lib/supabase-server";
import type { WordPhotoOption } from "@/lib/word-image";

/*
  "Підібрати фото" for a word card. The server asks Openverse (a free library of openly
  licensed photos, run by WordPress; no key needed) and returns a few options. The teacher
  picks one; the server then fetches its small copy so it can be kept in her browser.
  Children's devices never call this route or any outside website.

  Safety for 9–10-year-olds:
  - stock-photo sources first (StockSnap, Rawpixel), Wikimedia Commons only to fill up;
  - Openverse's own filter hides photos marked as mature;
  - titles and tags with adult, scary or brand words are dropped here;
  - the teacher always chooses herself, nothing is put on a card automatically.

  Not open to everyone: only same-site requests from a browser; with the database connected,
  only a signed-in teacher. Limits per address and per day keep Openverse's free quota
  (200 searches a day for the whole server) from being spent by someone else.
*/

const OPENVERSE = "https://api.openverse.org/v1/images/";
const OPTIONS = 8;
const STOCK_SOURCES = "stocksnap,rawpixel";
const FILL_SOURCES = "wikimedia";
/** Open licences that allow any use, also in paid lessons. */
const LICENSES = "cc0,pdm,by,by-sa";
const MAX_WORD_LENGTH = 60;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const SEARCHES_PER_ADDRESS = 30;
const ADDRESS_WINDOW_MS = 10 * 60 * 1000;
/** Openverse allows 200 a day without a key; one search can take two calls. */
const CALLS_PER_DAY = 180;
const CACHE_MS = 24 * 60 * 60 * 1000;

/** Not for children's cards: adult, scary, violent, brands and characters. */
const BLOCKED_WORDS = [
  "nude", "naked", "nsfw", "sexy", "sex", "erotic", "lingerie", "bikini", "underwear",
  "topless", "kiss", "couple", "boyfriend", "girlfriend", "romance", "wedding night",
  "dead", "death", "died", "corpse", "skull", "blood", "bloody", "murder", "kill", "killer", "killing",
  "crime", "war", "weapon", "gun", "rifle", "pistol", "knife", "hatchet", "bomb",
  "army", "military", "soldier", "injury", "wound", "surgery", "hospital", "funeral",
  "grave", "cemetery", "horror", "scary", "zombie", "monster", "demon", "devil",
  "drug", "cigarette", "smoking", "tobacco", "alcohol", "beer", "wine", "vodka",
  "whisky", "cocktail", "drunk", "casino", "gambling",
  "logo", "brand", "trademark", "iphone", "ipad", "macbook", "imac", "apple inc",
  "samsung", "google", "microsoft", "nike", "adidas", "coca-cola", "pepsi",
  "mcdonald", "starbucks", "disney", "pixar", "marvel", "pokemon", "pokémon",
  "minecraft", "lego", "barbie", "mario", "nintendo", "playstation", "xbox",
  "mickey", "spider-man", "spiderman", "batman", "superman", "harry potter",
  "politics", "political", "election", "protest", "religion",
];

const SOURCE_NAMES: Record<string, string> = {
  stocksnap: "StockSnap",
  rawpixel: "Rawpixel",
  wikimedia: "Wikimedia Commons",
};

type OpenverseImage = {
  id: string;
  title?: string | null;
  creator?: string | null;
  license: string;
  license_version?: string | null;
  license_url?: string | null;
  foreign_landing_url?: string | null;
  source: string;
  thumbnail: string;
  mature?: boolean;
  tags?: { name: string }[] | null;
};

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

/* Small in-memory limits: enough for one server process; the database era can move them. */
const searchesByAddress = new Map<string, number[]>();
let day = "";
let callsToday = 0;
const cache = new Map<string, { at: number; options: WordPhotoOption[] }>();

const addressOf = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  request.headers.get("x-real-ip") ||
  "local";

const allowSearch = (address: string) => {
  const now = Date.now();
  const recent = (searchesByAddress.get(address) ?? []).filter(
    (at) => now - at < ADDRESS_WINDOW_MS,
  );
  if (recent.length >= SEARCHES_PER_ADDRESS) return false;
  searchesByAddress.set(address, [...recent, now]);
  return true;
};

const takeDailyCall = () => {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    callsToday = 0;
  }
  if (callsToday >= CALLS_PER_DAY) return false;
  callsToday += 1;
  return true;
};

/** Same site only: a browser sends "same-origin" for the app's own fetches. */
const fromThisSite = (request: Request) =>
  request.headers.get("sec-fetch-site") === "same-origin";

/** Whole words only ("war" is not "warm"); a word the teacher searches for herself is fine. */
const isSafe = (image: OpenverseImage, searched: string) => {
  if (image.mature) return false;
  const text = [image.title ?? "", ...(image.tags ?? []).map((tag) => tag.name)]
    .join(" ")
    .toLowerCase();
  return !BLOCKED_WORDS.some(
    (word) =>
      !searched.includes(word) &&
      new RegExp(`(^|[^\\p{L}])${word}s?(?![\\p{L}])`, "u").test(text),
  );
};

const licenseLabel = (image: OpenverseImage) => {
  const code = image.license.toLowerCase();
  if (code === "cc0") return "CC0";
  if (code === "pdm") return "Суспільне надбання";
  return `CC ${code.toUpperCase()}${image.license_version ? ` ${image.license_version}` : ""}`;
};

const cleanTitle = (title: string) =>
  title
    .replace(/<[^>]*>/g, "")
    .replace(/^File:/i, "")
    .replace(/\.(jpe?g|png|svg|gif|webp)$/i, "")
    .trim();

const toOption = (image: OpenverseImage, word: string): WordPhotoOption => ({
  id: image.id,
  thumbnailUrl: image.thumbnail,
  title: cleanTitle(image.title ?? "") || word,
  creator: image.creator?.trim() || "автор не вказаний",
  license: licenseLabel(image),
  licenseUrl: image.license_url ?? "https://creativecommons.org/licenses/",
  pageUrl: image.foreign_landing_url ?? `https://openverse.org/image/${image.id}`,
  sourceName: SOURCE_NAMES[image.source] ?? image.source,
});

const searchOpenverse = async (word: string, sources: string) => {
  if (!takeDailyCall()) return null;
  const url = new URL(OPENVERSE);
  url.searchParams.set("q", word);
  url.searchParams.set("license", LICENSES);
  url.searchParams.set("source", sources);
  url.searchParams.set("mature", "false");
  url.searchParams.set("page_size", "20");
  const response = await fetch(url, {
    headers: { "User-Agent": "kids-english-flashcards/1.0" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`openverse ${response.status}`);
  const data: unknown = await response.json();
  return data && typeof data === "object" && "results" in data && Array.isArray(data.results)
    ? (data.results as OpenverseImage[])
    : [];
};

const search = async (word: string) => {
  const key = word.toLowerCase();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.options;

  const seen = new Set<string>();
  const options: WordPhotoOption[] = [];
  const add = (images: OpenverseImage[]) => {
    for (const image of images) {
      if (options.length >= OPTIONS) return;
      const title = cleanTitle(image.title ?? "").toLowerCase();
      // Stock libraries repeat the same shoot under one title: keep one of each.
      if (!isSafe(image, key) || seen.has(image.id) || seen.has(title)) continue;
      seen.add(image.id);
      if (title) seen.add(title);
      options.push(toOption(image, word));
    }
  };

  const stock = await searchOpenverse(word, STOCK_SOURCES);
  if (stock === null) return null;
  add(stock);
  if (options.length < OPTIONS) {
    const fill = await searchOpenverse(word, FILL_SOURCES);
    if (fill) add(fill);
  }
  cache.set(key, { at: Date.now(), options });
  return options;
};

const OPENVERSE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The small copy of one picked photo, so the teacher's browser can keep it. */
const fetchThumbnail = async (id: string) => {
  const response = await fetch(`${OPENVERSE}${id}/thumb/`, {
    headers: { "User-Agent": "kids-english-flashcards/1.0" },
    signal: AbortSignal.timeout(15_000),
  });
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !type.startsWith("image/")) return null;
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > MAX_IMAGE_BYTES) return null;
  return new Response(bytes, {
    headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" },
  });
};

export const POST = async (request: Request) => {
  if (!fromThisSite(request)) return fail(403, "Пошук фото працює лише з цього сайту.");
  if (!(await isTeacherRequest(request))) return fail(401, TEACHER_ONLY_MESSAGE);

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail(400, "Порожній запит.");

  if ("id" in body && typeof body.id === "string") {
    if (!OPENVERSE_ID.test(body.id)) return fail(400, "Невідоме фото.");
    if (!allowSearch(addressOf(request)))
      return fail(429, "Забагато запитів. Спробуйте за кілька хвилин.");
    const image = await fetchThumbnail(body.id).catch(() => null);
    return image ?? fail(502, "Не вдалося завантажити це фото. Оберіть інше.");
  }

  const word =
    "word" in body && typeof body.word === "string"
      ? body.word.trim().replace(/\s+/g, " ")
      : "";
  if (!word || word.length > MAX_WORD_LENGTH || !/^[\p{L}\p{N}' .,-]+$/u.test(word))
    return fail(400, "Напишіть англійське слово, до якого шукати фото.");
  if (!allowSearch(addressOf(request)))
    return fail(429, "Забагато пошуків. Спробуйте за кілька хвилин.");

  try {
    const options = await search(word);
    if (options === null)
      return fail(429, "Сьогоднішній ліміт пошуку фото вичерпано. Завтра знову можна, а своє фото можна завантажити вже зараз.");
    return Response.json({ options });
  } catch {
    return fail(502, "Бібліотека фото зараз не відповідає. Спробуйте ще раз або завантажте своє фото.");
  }
};
