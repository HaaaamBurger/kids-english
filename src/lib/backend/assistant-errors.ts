import { BackendError } from "./backend-client";
import { SONG_LYRICS_MAX_LENGTH } from "@/lib/song";
import { ASSISTANT_LIMITS } from "./assistant-limits";
import { BACKEND_ERROR_CODES } from "./backend-config";

/*
  The backend answers the AI helpers' failures with stable codes; each screen shows its own Ukrainian text.
  AI_* come from the generic AI (no key, rate limit…), ASSISTANT_* from the helper itself.
*/

export const ASSISTANT_ERROR_CODES = {
  aiNotConfigured: "AI_NOT_CONFIGURED",
  aiKeyRejected: "AI_KEY_REJECTED",
  aiRateLimited: "AI_RATE_LIMITED",
  aiRequestRejected: "AI_REQUEST_REJECTED",
  aiProviderFailed: "AI_PROVIDER_FAILED",
  refused: "ASSISTANT_AI_REFUSED",
  truncated: "ASSISTANT_AI_ANSWER_TRUNCATED",
  invalidAnswer: "ASSISTANT_AI_ANSWER_INVALID",
  emptyAnswer: "ASSISTANT_AI_ANSWER_EMPTY",
  bookPagesMissing: "ASSISTANT_BOOK_PAGES_MISSING",
  bookPagesUnreadable: "ASSISTANT_BOOK_PAGES_UNREADABLE",
  bookPageCountOutOfRange: "ASSISTANT_BOOK_PAGE_COUNT_OUT_OF_RANGE",
  bookPagesTooLarge: "ASSISTANT_BOOK_PAGES_TOO_LARGE",
  uploadTooLarge: "STORAGE_FILE_TOO_LARGE",
  chatNotStartedByUser: "ASSISTANT_CHAT_NOT_STARTED_BY_USER",
  unauthorized: "UNAUTHORIZED",
  invalidToken: "INVALID_TOKEN",
  accessDenied: "ACCESS_DENIED",
} as const;

const CODES = ASSISTANT_ERROR_CODES;

export const ASSISTANT_TEXTS = {
  teacherOnly: "Це може лише вчителька. Увійдіть у кабінет ще раз.",
  aiNotConfigured:
    "Немає ключа ШІ на сервері. Додайте ANTHROPIC_API_KEY у налаштування бекенду й перезапустіть його.",
  aiKeyRejected: "Ключ ШІ не підходить. Перевірте ANTHROPIC_API_KEY на бекенді.",
  aiRateLimited: "ШІ зараз перевантажений. Спробуйте за хвилину.",
  aiRequestRejected: "ШІ не прийняв запит. Спробуйте ще раз.",
  aiProviderFailed: "Помилка ШІ. Спробуйте ще раз.",
  invalidAnswer: "ШІ повернув незрозумілу відповідь. Спробуйте ще раз.",
  offline: "Немає зв’язку із сервером. Спробуйте ще раз.",
  serverError: (status: number) => `Помилка сервера (${status}).`,
} as const;

/** What one screen says for each code; codes it leaves out get the common texts. */
export type AssistantErrorTexts = {
  byCode: Partial<Record<string, string>>;
  offline?: string;
};

const COMMON_TEXTS_BY_CODE: Record<string, string> = {
  [CODES.aiNotConfigured]: ASSISTANT_TEXTS.aiNotConfigured,
  [CODES.aiKeyRejected]: ASSISTANT_TEXTS.aiKeyRejected,
  [CODES.aiRateLimited]: ASSISTANT_TEXTS.aiRateLimited,
  [CODES.aiRequestRejected]: ASSISTANT_TEXTS.aiRequestRejected,
  [CODES.aiProviderFailed]: ASSISTANT_TEXTS.aiProviderFailed,
  [CODES.invalidAnswer]: ASSISTANT_TEXTS.invalidAnswer,
  [CODES.unauthorized]: ASSISTANT_TEXTS.teacherOnly,
  [CODES.invalidToken]: ASSISTANT_TEXTS.teacherOnly,
  [CODES.accessDenied]: ASSISTANT_TEXTS.teacherOnly,
};

export const assistantErrorMessage = (error: unknown, texts: AssistantErrorTexts) => {
  if (!(error instanceof BackendError)) return texts.offline ?? ASSISTANT_TEXTS.offline;
  return (
    texts.byCode[error.code] ??
    COMMON_TEXTS_BY_CODE[error.code] ??
    ASSISTANT_TEXTS.serverError(error.status)
  );
};

const VALIDATION = BACKEND_ERROR_CODES.validationFailed;

/** Book pages over the size limit, whichever check caught them. */
const TOO_LARGE_PAGES = "Сторінки завеликі. Спробуйте менше сторінок за раз.";
const MISSING_PAGES = "Не отримала сторінки книги.";

export const BOOK_SCAN_ERROR_TEXTS: AssistantErrorTexts = {
  byCode: {
    [VALIDATION]: MISSING_PAGES,
    [CODES.bookPagesMissing]: MISSING_PAGES,
    [CODES.bookPagesUnreadable]: MISSING_PAGES,
    [CODES.bookPageCountOutOfRange]: `За раз можна до ${ASSISTANT_LIMITS.bookScanPages} сторінок.`,
    [CODES.bookPagesTooLarge]: TOO_LARGE_PAGES,
    [CODES.uploadTooLarge]: TOO_LARGE_PAGES,
    [CODES.refused]: "ШІ відмовився читати ці сторінки. Спробуйте інші сторінки.",
    [CODES.truncated]: "На цих сторінках забагато всього. Спробуйте менше сторінок за раз.",
  },
  offline: "Не вийшло прочитати сторінки. Спробуйте ще раз.",
};

export const LESSON_DRAFT_ERROR_TEXTS: AssistantErrorTexts = {
  byCode: {
    [VALIDATION]: "Не вистачає теми або рівня. Напишіть тему й спробуйте ще раз.",
    [CODES.refused]: "ШІ відмовився складати цей урок. Спробуйте сформулювати тему інакше.",
    [CODES.truncated]: "ШІ не встиг дописати чернетку. Спробуйте ще раз.",
  },
  offline: "Немає зв’язку із сервером. Перевірте інтернет і спробуйте ще раз.",
};

const MISHELKA_NO_REPLY = "Мішелька не змогла відповісти. Спробуйте інакше.";
const MISHELKA_EMPTY_MESSAGE = "Напишіть повідомлення Мішельці.";

export const MISHELKA_ERROR_TEXTS: AssistantErrorTexts = {
  byCode: {
    [VALIDATION]: MISHELKA_EMPTY_MESSAGE,
    [CODES.chatNotStartedByUser]: MISHELKA_EMPTY_MESSAGE,
    [CODES.refused]: MISHELKA_NO_REPLY,
    [CODES.emptyAnswer]: MISHELKA_NO_REPLY,
    [CODES.aiRateLimited]: "Мішелька зараз зайнята. Спробуйте за хвилину.",
  },
};

export const SONG_WORDS_ERROR_TEXTS: AssistantErrorTexts = {
  byCode: {
    [VALIDATION]: `Потрібен текст пісні (до ${SONG_LYRICS_MAX_LENGTH} символів).`,
    [CODES.refused]: "ШІ не зміг розібрати цю пісню. Спробуйте іншу або додайте слова самі.",
    [CODES.truncated]: "Пісня задовга для одного розбору. Скоротіть текст до куплету й приспіву.",
    [CODES.emptyAnswer]: "ШІ не повернув слів. Спробуйте ще раз.",
  },
};

const TRANSLATE_FAILED = "ШІ не зміг перекласти. Впишіть переклад самі.";

export const TRANSLATE_WORD_ERROR_TEXTS: AssistantErrorTexts = {
  byCode: {
    [VALIDATION]: "Потрібне англійське слово.",
    [CODES.refused]: TRANSLATE_FAILED,
    [CODES.truncated]: TRANSLATE_FAILED,
    [CODES.emptyAnswer]: TRANSLATE_FAILED,
    [CODES.invalidAnswer]: "ШІ повернув незрозумілу відповідь. Впишіть переклад самі.",
  },
  offline: "Немає зв’язку із сервером. Впишіть переклад самі.",
};

const WORD_GROUPS_FAILED = "ШІ не зміг розкласти слова. Спробуйте ще раз або розкладіть вручну.";

export const WORD_GROUPS_ERROR_TEXTS: AssistantErrorTexts = {
  byCode: {
    [VALIDATION]: "Потрібно щонайменше 2 слова.",
    [CODES.truncated]: "ШІ не встиг дописати теми. Спробуйте ще раз.",
    [CODES.refused]: WORD_GROUPS_FAILED,
    [CODES.invalidAnswer]: WORD_GROUPS_FAILED,
    [CODES.emptyAnswer]: WORD_GROUPS_FAILED,
  },
};
