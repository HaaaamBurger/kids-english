"use client";

import { Star } from "lucide-react";
import {
  ABSENCE_REASONS,
  ABSENCE_TITLES,
  isExcused,
  type Absence,
} from "@/lib/attendance";
import { cn } from "@/lib/cn";
import {
  MAX_STARS,
  SKILLS,
  SKILL_TITLES,
  type Skill,
  type SkillStars,
} from "@/lib/skills";

const STAR_VALUES = Array.from({ length: MAX_STARS }, (_, index) => index + 1);

const starWord = (count: number) =>
  count === 1 ? "зірка" : count < 5 ? "зірки" : "зірок";

type LessonSkillsPickerProps = {
  name: string;
  chosen: Skill[];
  onChange: (skills: Skill[]) => void;
};

/** Which of the four skills were in the lesson: only these get stars. */
export const LessonSkillsPicker = ({
  name,
  chosen,
  onChange,
}: LessonSkillsPickerProps) => {
  const toggle = (skill: Skill) =>
    onChange(
      chosen.includes(skill)
        ? chosen.filter((item) => item !== skill)
        : SKILLS.filter((item) => item === skill || chosen.includes(item)),
    );

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-bold text-ink">
        Що було на уроці?
      </legend>
      <p className="mb-2 text-sm text-ink-muted">
        Оцінки ставите лише за те, що відмітите.
      </p>
      <div className="flex flex-wrap gap-2">
        {SKILLS.map((skill) => (
          <label
            key={skill}
            className={cn(
              "flex cursor-pointer items-center rounded-full border-2 px-3 py-1.5 text-sm font-bold has-focus-visible:shadow-focus",
              chosen.includes(skill)
                ? "border-brand-600 bg-brand-50 text-ink"
                : "border-line-control bg-surface-card text-ink-muted",
            )}
          >
            <input
              type="checkbox"
              name={`${name}-${skill}`}
              checked={chosen.includes(skill)}
              onChange={() => toggle(skill)}
              className="sr-only"
            />
            {SKILL_TITLES[skill]}
          </label>
        ))}
      </div>
    </fieldset>
  );
};

type StarPickerProps = {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
};

/** 1–5 stars; tapping the chosen star again clears the grade. */
const StarPicker = ({ label, value, onChange }: StarPickerProps) => (
  <div role="radiogroup" aria-label={label} className="flex">
    {STAR_VALUES.map((stars) => {
      const isLit = value !== undefined && stars <= value;
      return (
        <button
          key={stars}
          type="button"
          role="radio"
          aria-checked={value === stars}
          aria-label={`${stars} ${starWord(stars)}`}
          onClick={() => onChange(value === stars ? undefined : stars)}
          className="grid size-9 place-items-center rounded-full hover:bg-gold-100 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Star
            aria-hidden="true"
            className={cn(
              "size-6",
              isLit ? "fill-gold-600 text-gold-700" : "text-line-strong",
            )}
            strokeWidth={2}
          />
        </button>
      );
    })}
  </div>
);

type StudentStarsProps = {
  studentName: string;
  skills: Skill[];
  stars: SkillStars;
  onChange: (stars: SkillStars) => void;
};

/** One child's stars, one row per skill that was in the lesson. */
export const StudentStars = ({
  studentName,
  skills,
  stars,
  onChange,
}: StudentStarsProps) => {
  const setSkillStars = (skill: Skill, value: number | undefined) => {
    const next = { ...stars };
    if (value === undefined) delete next[skill];
    else next[skill] = value;
    onChange(next);
  };

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {skills.map((skill) => (
        <div key={skill} className="flex items-center gap-1">
          <span className="w-24 text-sm font-bold text-ink-muted">
            {SKILL_TITLES[skill]}
          </span>
          <StarPicker
            label={`${studentName}: ${SKILL_TITLES[skill]}`}
            value={stars[skill]}
            onChange={(value) => setSkillStars(skill, value)}
          />
        </div>
      ))}
    </div>
  );
};

/** Saved stars, shown compactly: "Слова ★ 4". */
export const StarsSummary = ({ stars }: { stars: SkillStars }) => (
  <ul className="flex flex-wrap gap-1.5">
    {SKILLS.filter((skill) => stars[skill]).map((skill) => (
      <li
        key={skill}
        className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-xs font-bold text-gold-800"
      >
        {SKILL_TITLES[skill]}
        <Star
          aria-hidden="true"
          className="size-3 fill-gold-600 text-gold-700"
        />
        {stars[skill]}
      </li>
    ))}
  </ul>
);

/** Stars only for the skills still chosen in the lesson. */
export const starsForSkills = (
  stars: SkillStars | undefined,
  skills: Skill[],
): SkillStars =>
  Object.fromEntries(
    skills.flatMap((skill) => {
      const value = stars?.[skill];
      return value ? [[skill, value]] : [];
    }),
  );

export const hasStars = (stars: SkillStars | undefined) =>
  Object.keys(stars ?? {}).length > 0;

type AttendancePickerProps = {
  name: string;
  studentName: string;
  absence: Absence | undefined;
  onChange: (absence: Absence | undefined) => void;
};

/** Was the child in class? If not, why: a good reason keeps the lesson out of their marks. */
export const AttendancePicker = ({
  name,
  studentName,
  absence,
  onChange,
}: AttendancePickerProps) => (
  <div className="flex flex-col gap-2">
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">Чи був {studentName} на уроці</legend>
      <ChoiceChip
        name={name}
        isChecked={!absence}
        onCheck={() => onChange(undefined)}
      >
        На уроці
      </ChoiceChip>
      <ChoiceChip
        name={name}
        isChecked={Boolean(absence)}
        onCheck={() => onChange(absence ?? "ill")}
      >
        Відсутній(я)
      </ChoiceChip>
    </fieldset>
    {absence && (
      <fieldset className="flex flex-col gap-1.5 rounded-[12px] bg-surface-muted p-2.5">
        <legend className="sr-only">Причина відсутності</legend>
        <p aria-hidden="true" className="text-sm font-bold text-ink">
          Причина
        </p>
        <div className="flex flex-wrap gap-2">
          {ABSENCE_REASONS.map((reason) => (
            <ChoiceChip
              key={reason}
              name={`${name}-reason`}
              isChecked={absence === reason}
              onCheck={() => onChange(reason)}
            >
              {ABSENCE_TITLES[reason]}
            </ChoiceChip>
          ))}
        </div>
        <p className="text-xs text-ink-muted">
          {isExcused(absence)
            ? "Урок не рахується в оцінках. Дитина може наздогнати його вдома й отримати за це бали до скрині."
            : "Урок рахується як нуль, і за нього не буде балів навіть після проходження вдома."}
        </p>
      </fieldset>
    )}
  </div>
);

type ChoiceChipProps = {
  name: string;
  isChecked: boolean;
  onCheck: () => void;
  children: React.ReactNode;
};

const ChoiceChip = ({
  name,
  isChecked,
  onCheck,
  children,
}: ChoiceChipProps) => (
  <label
    className={cn(
      "flex cursor-pointer items-center rounded-full border-2 px-3 py-1 text-sm font-bold has-focus-visible:shadow-focus",
      isChecked
        ? "border-brand-600 bg-brand-50 text-ink"
        : "border-line-control bg-surface-card text-ink-muted",
    )}
  >
    <input
      type="radio"
      name={name}
      checked={isChecked}
      onChange={onCheck}
      className="sr-only"
    />
    {children}
  </label>
);

/** «Відсутній · Хворіє» on the saved lesson; unexcused absence stands out. */
export const AbsenceChip = ({ absence }: { absence: Absence }) => (
  <span
    className={cn(
      "w-max rounded-full px-2.5 py-0.5 text-xs font-bold",
      isExcused(absence)
        ? "bg-sky-100 text-sky-700"
        : "bg-peach-100 text-peach-700",
    )}
  >
    Відсутній(я) · {ABSENCE_TITLES[absence]}
  </span>
);
