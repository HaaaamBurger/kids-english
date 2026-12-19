/*
  Absence from a class lesson. The teacher marks it with a reason and can change it later.
  A good reason (ill, family) keeps the lesson out of the child's marks, and they can catch it up
  at home. No good reason: the lesson counts as zero and catching up gives nothing.
*/

export const ABSENCE_REASONS = ["ill", "family", "other-excused", "unexcused"] as const;
export type Absence = (typeof ABSENCE_REASONS)[number];

export const ABSENCE_TITLES: Record<Absence, string> = {
  ill: "Хворіє",
  family: "Сімейні обставини",
  "other-excused": "Інша поважна причина",
  unexcused: "Без поважної причини",
};

export const isAbsence = (value: unknown): value is Absence =>
  typeof value === "string" && (ABSENCE_REASONS as readonly string[]).includes(value);

export const isExcused = (absence: Absence) => absence !== "unexcused";
