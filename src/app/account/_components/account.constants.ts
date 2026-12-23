export const ACCOUNT_ROUTES = { cabinet: "/teacher" } as const;
export const TOKEN_PARAM = "token";

export const VERIFY_TEXTS = {
  title: "Підтвердження пошти",
  checking: "Перевіряю посилання…",
  failed: "Посилання не спрацювало: воно застаріло або вже використане.",
  hint: "Увійдіть у кабінет: якщо пошта ще не підтверджена, там можна надіслати лист ще раз.",
  toCabinet: "До входу в кабінет",
} as const;

export const RESET_TEXTS = {
  title: "Новий пароль",
  lead: "Придумайте новий пароль: від 8 до 72 символів.",
  password: "Новий пароль",
  repeat: "Повторіть пароль",
  submit: "Зберегти й увійти",
  busy: "Зберігаю…",
  mismatch: "Паролі не збігаються",
  tooShort: "Пароль має бути від 8 до 72 символів",
  failed: "Посилання застаріло або вже використане. Попросіть новий лист на сторінці входу.",
  fallback: "Не вдалося зберегти пароль. Спробуйте ще раз.",
  toCabinet: "До входу в кабінет",
} as const;
