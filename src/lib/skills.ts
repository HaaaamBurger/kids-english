/*
  The four skills the school grades: words, grammar, listening and speaking.
  Every game trains one of them, and the teacher gives stars for them after a class lesson.
*/

export const SKILLS = ["words", "grammar", "listening", "speaking"] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_TITLES: Record<Skill, string> = {
  words: "Слова",
  grammar: "Граматика",
  listening: "Слухання",
  speaking: "Говоріння",
};

export const MAX_STARS = 5;

/** Stars for the skills that were in the lesson; a skill the child wasn't graded on is left out. */
export type SkillStars = Partial<Record<Skill, number>>;

export const isSkill = (value: unknown): value is Skill =>
  SKILLS.some((skill) => skill === value);

/** Keeps only whole stars from 1 to MAX_STARS for known skills. */
export const cleanStars = (raw: unknown): SkillStars => {
  if (typeof raw !== "object" || raw === null) return {};

  const entries = Object.entries(raw).filter(
    ([skill, stars]) =>
      isSkill(skill) &&
      Number.isInteger(stars) &&
      Number(stars) >= 1 &&
      Number(stars) <= MAX_STARS,
  );

  return Object.fromEntries(entries);
};
