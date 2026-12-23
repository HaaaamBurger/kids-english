import { BackendError } from "@/lib/backend/backend-client";
import { BACKEND_ERROR_CODES } from "@/lib/backend/backend-config";

export const JOIN_ERRORS = {
  nameRequired: "Напиши, як тебе звати",
  fallback: "Не вийшло. Спробуй ще раз.",
} as const;

const JOIN_ERRORS_BY_CODE: Record<string, string> = {
  [BACKEND_ERROR_CODES.groupFull]:
    "У групі вже всі місця зайняті. Попроси вчительку твоє особисте посилання.",
  [BACKEND_ERROR_CODES.inviteCodeNotFound]: "Код не знайдено",
  [BACKEND_ERROR_CODES.accountSignedIn]:
    "У цьому браузері увійшла вчителька. Відкрий посилання в іншому браузері або в режимі інкогніто.",
  [BACKEND_ERROR_CODES.validationFailed]: JOIN_ERRORS.nameRequired,
};

export const joinErrorMessage = (error: unknown) =>
  error instanceof BackendError
    ? (JOIN_ERRORS_BY_CODE[error.code] ?? JOIN_ERRORS.fallback)
    : JOIN_ERRORS.fallback;
