import { cn } from "@/lib/cn";
import {
  KID_LEVELS,
  type KidWord,
  type KidWordLevel,
} from "@/lib/kid-dictionary";
import { plural } from "@/lib/plural";

const countOf = (words: KidWord[], level: KidWordLevel) =>
  words.filter((word) => word.level === level).length;

/** One bar split by level: 💎 blue, ⭐ green, 🌱 orange, the rest grey. */
export const KidProgressBar = ({
  words,
  className,
}: {
  words: KidWord[];
  className?: string;
}) => {
  const known = words.filter(
    (word) => word.level === "know" || word.level === "master",
  ).length;
  return (
    <span
      role="img"
      aria-label={`Знаю ${known} з ${words.length} ${plural(words.length, "слова", "слів", "слів")}`}
      className={cn(
        "flex h-4 overflow-hidden rounded-full border-2 border-ink/15 bg-surface-muted",
        className,
      )}
    >
      {KID_LEVELS.filter(({ level }) => level !== "new").map(
        ({ level, bar }) => {
          const count = countOf(words, level);
          if (count === 0) return null;
          return (
            <span
              key={level}
              className={cn("h-full", bar)}
              style={{ width: `${(count / words.length) * 100}%` }}
            />
          );
        },
      )}
    </span>
  );
};

/** 💎 3 · ⭐ 5 · 🌱 2 · ○ 4 with the words under the numbers. */
export const KidLevelCounts = ({ words }: { words: KidWord[] }) => (
  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {KID_LEVELS.map(({ level, icon, title, chip }) => (
      <li
        key={level}
        className={cn(
          "flex items-center gap-2 rounded-[16px] border-2 border-b-4 px-3 py-2",
          chip,
        )}
      >
        <span aria-hidden="true" className="text-xl">
          {icon}
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-display text-2xl font-bold text-ink tabular-nums">
            {countOf(words, level)}
          </span>
          <span className="text-xs font-bold text-ink-muted">{title}</span>
        </span>
      </li>
    ))}
  </ul>
);
