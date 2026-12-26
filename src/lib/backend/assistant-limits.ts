/** The backend's limits for the AI helpers; the forms stop earlier so the request never fails on them. */
export const ASSISTANT_LIMITS = {
  /** At most this many book pages per scan: keeps the answer complete and the price small. */
  bookScanPages: 30,
  lessonMaterialLength: 6000,
} as const;
