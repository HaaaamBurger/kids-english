/*
  English → Ukrainian with Chrome's built-in, on-device Translator API (Chrome 138+).
  Nothing is sent to a server and it's free. Other browsers return "unavailable",
  and the UI then relies on the browser's own spell check.
*/

type TranslatorAvailability =
  "available" | "downloadable" | "downloading" | "unavailable";

type TranslatorInstance = { translate: (text: string) => Promise<string> };

type TranslatorFactory = {
  availability: (options: {
    sourceLanguage: string;
    targetLanguage: string;
  }) => Promise<TranslatorAvailability>;
  create: (options: {
    sourceLanguage: string;
    targetLanguage: string;
  }) => Promise<TranslatorInstance>;
};

const LANGUAGES = { sourceLanguage: "en", targetLanguage: "uk" };
/** Some embedded browsers expose the API but never answer; give up instead of waiting forever. */
const TIMEOUT_MS = 4000;

const withTimeout = <T>(promise: Promise<T>): Promise<T> =>
  Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      window.setTimeout(
        () => reject(new Error("Translator timed out")),
        TIMEOUT_MS,
      ),
    ),
  ]);

const getFactory = (): TranslatorFactory | null => {
  if (typeof window === "undefined") return null;
  const candidate = (window as unknown as { Translator?: TranslatorFactory })
    .Translator;
  return candidate ?? null;
};

let translatorPromise: Promise<TranslatorInstance | null> | null = null;

export const translatorAvailability =
  async (): Promise<TranslatorAvailability> => {
    const factory = getFactory();
    if (!factory) return "unavailable";
    try {
      return await withTimeout(factory.availability(LANGUAGES));
    } catch {
      return "unavailable";
    }
  };

/** Creating may download a language pack the first time, so call it from a click when possible. */
const getTranslator = () => {
  translatorPromise ??= (async () => {
    const factory = getFactory();
    if (!factory) return null;
    try {
      if (
        (await withTimeout(factory.availability(LANGUAGES))) === "unavailable"
      )
        return null;
      return await withTimeout(factory.create(LANGUAGES));
    } catch {
      translatorPromise = null;
      return null;
    }
  })();
  return translatorPromise;
};

export type TranslationCheck =
  | { status: "ok"; suggestion: string }
  /** The translator returned the word unchanged: usually a typo or a non-English word. */
  | { status: "unknown" }
  | { status: "unavailable" };

const normalize = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/, "");

export const translateWord = async (
  term: string,
): Promise<TranslationCheck> => {
  const translator = await getTranslator();
  if (!translator) return { status: "unavailable" };
  try {
    const result = (
      await withTimeout(translator.translate(term.trim()))
    ).trim();
    if (!result || normalize(result) === normalize(term))
      return { status: "unknown" };
    return { status: "ok", suggestion: result };
  } catch {
    return { status: "unavailable" };
  }
};

/** Loose comparison so "кухня" and "Кухня." count as the same translation. */
export const sameTranslation = (a: string, b: string) =>
  normalize(a) === normalize(b);
