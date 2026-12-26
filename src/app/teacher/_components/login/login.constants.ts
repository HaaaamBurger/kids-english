import { BACKEND_ERROR_CODES } from "@/lib/backend/backend-config";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;
export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

/** The backend sends the browser back with ?google=failed when Google sign-in did not work. */
export const GOOGLE_FAILED_PARAM = "google";
export const GOOGLE_FAILED_VALUE = "failed";

/** sign-up-sent / reset-sent: the letter is on its way. */
export type LoginView = "sign-in" | "sign-up" | "forgot" | "sign-up-sent" | "reset-sent";

export const LOGIN_TITLES: Record<LoginView, string> = {
  "sign-in": "Вхід для вчительки",
  "sign-up": "Новий акаунт вчительки",
  forgot: "Новий пароль",
  "sign-up-sent": "Перевірте пошту",
  "reset-sent": "Перевірте пошту",
};

export const CREDENTIALS_TEXTS = {
  "sign-in": {
    lead: "Увійдіть поштою й паролем.",
    submit: "Увійти",
    busy: "Входжу…",
    switchPrompt: "Ще немає акаунта?",
    switchAction: "Створити",
    passwordAutocomplete: "current-password",
  },
  "sign-up": {
    lead: "Пароль: від 8 до 72 символів. Ми надішлемо лист, щоб підтвердити пошту.",
    submit: "Створити акаунт",
    busy: "Створюю…",
    switchPrompt: "Вже є акаунт?",
    switchAction: "Увійти",
    passwordAutocomplete: "new-password",
  },
} as const;

export const LOGIN_TEXTS = {
  forgotLink: "Забули пароль?",
  forgotLead: "Напишіть пошту акаунта: надішлемо посилання, щоб задати новий пароль.",
  forgotSubmit: "Надіслати посилання",
  forgotBusy: "Надсилаю…",
  backToSignIn: "Повернутися до входу",
  signUpSent: (email: string) =>
    `Ми надіслали лист на ${email}. Відкрийте посилання в ньому, щоб підтвердити пошту й увійти.`,
  resetSent: (email: string) =>
    `Якщо акаунт з поштою ${email} є, ми надіслали на неї посилання для нового пароля. Воно діє 1 годину.`,
  noLetter: "Немає листа? Перевірте «Спам» або надішліть ще раз за хвилину.",
  resend: "Надіслати лист ще раз",
  resent: "Лист надіслано ще раз.",
  divider: "або",
  google: "Продовжити з Google",
} as const;

export const LOGIN_ERRORS = {
  invalidEmail: "Перевірте адресу пошти",
  shortPassword: `Пароль має бути від ${PASSWORD_MIN_LENGTH} до ${PASSWORD_MAX_LENGTH} символів`,
  fallback: "Не вдалося. Спробуйте ще раз.",
  google: "Не вдалося увійти через Google. Спробуйте ще раз.",
} as const;

/** What the teacher sees for the backend's error codes. */
export const LOGIN_ERRORS_BY_CODE: Record<string, string> = {
  [BACKEND_ERROR_CODES.invalidCredentials]: "Пошта або пароль неправильні",
  [BACKEND_ERROR_CODES.emailTaken]: "Акаунт з цією поштою вже є. Увійдіть.",
  [BACKEND_ERROR_CODES.emailNotVerified]:
    "Спершу підтвердьте пошту: відкрийте посилання з листа, який ми надіслали.",
  [BACKEND_ERROR_CODES.googleTokenInvalid]: LOGIN_ERRORS.google,
  [BACKEND_ERROR_CODES.validationFailed]: LOGIN_ERRORS.shortPassword,
};
