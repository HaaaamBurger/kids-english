/*
  The app's own backend (yapi-go-be) keeps all data. The browser calls it through this app's /be/*
  rewrite, so its HttpOnly session cookies belong to this site.
*/

export const BACKEND_PREFIX = "/be";

export const BACKEND_PATHS = {
  me: "/auth/me",
  signIn: "/auth/sign-in",
  signUp: "/auth/sign-up",
  refresh: "/auth/refresh",
  logOut: "/auth/log-out",
  verifyEmail: "/auth/verify-email",
  resendVerification: "/auth/verify-email/resend",
  passwordReset: "/auth/password-reset",
  passwordResetConfirm: "/auth/password-reset/confirm",
  providers: "/auth/providers",
  googleStart: "/auth/google/start",
  classroom: "/classroom",
  content: "/content",
  contentSettings: "/content/settings",
  progress: "/progress",
  join: "/join",
  claim: "/claim",
  myAvatar: "/students/me/avatar",
  group: (id: string) => `/groups/${id}`,
  student: (id: string) => `/students/${id}`,
  studentLink: (id: string) => `/students/${id}/link`,
  lesson: (id: string) => `/lessons/${id}`,
  lessonFeedback: (lessonId: string) => `/lessons/${lessonId}/feedback`,
  lessonNote: (lessonId: string, studentId: string) =>
    `/lessons/${lessonId}/notes/${studentId}`,
  chatMessage: (id: string) => `/messages/${id}`,
  invite: (code: string) => `/join/${encodeURIComponent(code)}`,
  book: (id: string) => `/books/${encodeURIComponent(id)}`,
  unit: (id: string) => `/units/${encodeURIComponent(id)}`,
  completion: (id: string) => `/completions/${id}`,
  practice: (id: string) => `/practices/${id}`,
  legendary: (id: string) => `/legendaries/${id}`,
  photoSubmission: (id: string) => `/photo-submissions/${id}`,
  gear: (studentId: string) => `/gear/${studentId}`,
  liveRoom: (groupId: string) => `/live/${groupId}`,
  files: "/files",
  file: (id: string) => `/files/${id}`,
} as const;

/** Error codes the screens react to; the backend never renames them. */
export const BACKEND_ERROR_CODES = {
  deviceRevoked: "AUTH_STUDENT_DEVICE_REVOKED",
  accountSignedIn: "AUTH_ACCOUNT_SIGNED_IN",
  invalidCredentials: "AUTH_INVALID_CREDENTIALS",
  emailNotVerified: "AUTH_EMAIL_NOT_VERIFIED",
  emailTokenInvalid: "AUTH_EMAIL_TOKEN_INVALID",
  googleTokenInvalid: "AUTH_GOOGLE_TOKEN_INVALID",
  emailTaken: "AUTH_EMAIL_ALREADY_TAKEN",
  validationFailed: "VALIDATION_FAILED",
  inviteCodeNotFound: "CLASSROOM_INVITE_CODE_NOT_FOUND",
  groupFull: "CLASSROOM_GROUP_FULL",
  linkNotFound: "CLASSROOM_LINK_NOT_FOUND",
} as const;

export const HTTP_STATUS = {
  noContent: 204,
  unauthorized: 401,
  notFound: 404,
} as const;

export const TEACHER_ROLES: readonly string[] = ["TEACHER", "ADMIN"];
export const STUDENT_ROLE = "STUDENT";
