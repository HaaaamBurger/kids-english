export const LEVELS = [
  "Pre-A1",
  "A1",
  "A1+",
  "A2",
  "A2+",
  "B1",
  "B1+",
  "B2",
] as const;

export type Level = (typeof LEVELS)[number];

export const levelIndex = (level: Level) => LEVELS.indexOf(level);
