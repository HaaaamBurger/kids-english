"use client";

import { plural } from "@/lib/plural";
import type { WeekSummary } from "./week-summary";

/*
  The first block of «Огляд»: today's date, «Тиждень Соломії» underlined in lime as the heading,
  the brightest moment of the week as its subheading, the week in two sentences and three chips (new words,
  homework, days in a row). The picture — the puppy with a book on lilac — is the banner's
  background from 768px up, the text kept clear of the puppy; on a phone only the lilac stays.
*/

const dateFormatter = new Intl.DateTimeFormat("uk-UA", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const dayFormatter = new Intl.DateTimeFormat("uk-UA", { day: "numeric" });
const dayMonthFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

/** On Monday: «Минулий тиждень · 7–13 грудня» (or «30 листопада – 6 грудня»). */
const lastWeekLabel = (monday: Date) => {
  const from = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() - 7,
  );
  const to = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() - 1,
  );
  const range =
    from.getMonth() === to.getMonth()
      ? `${dayFormatter.format(from)}–${dayMonthFormatter.format(to)}`
      : `${dayMonthFormatter.format(from)} – ${dayMonthFormatter.format(to)}`;
  return `Минулий тиждень · ${range}`;
};

/*
  The child's first name in the genitive, for «Тиждень Соломії». Covers the usual Ukrainian
  first names; an unusual one is left as it is rather than declined wrongly.
*/
export const genitiveName = (name: string) => {
  const word = name.trim();
  if (/ія$/.test(word)) return word.replace(/ія$/, "ії"); // Соломія → Соломії
  if (/[аеиоуєюя]я$/i.test(word)) return word.replace(/я$/, "ї"); // Мая → Маї
  if (/я$/.test(word)) return word.replace(/я$/, "і"); // Оля → Олі
  if (/[жчшщ]а$/.test(word)) return word.replace(/а$/, "і"); // Даша → Даші
  if (/а$/.test(word)) return word.replace(/а$/, "и"); // Оксана → Оксани
  if (/ій$/.test(word)) return word.replace(/й$/, "я"); // Андрій → Андрія
  if (/ь$/.test(word)) return word.replace(/ь$/, "я"); // Василь → Василя
  if (/о$/.test(word)) return word.replace(/о$/, "а"); // Дмитро → Дмитра
  if (/[бвгґдзклмнпрстфхцчшщж]$/.test(word)) return `${word}а`; // Іван → Івана
  return word;
};

/** «Тиждень Соломії»: the lime brush stroke under it. */
const Underline = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 12"
    preserveAspectRatio="none"
    className="absolute -bottom-2 left-0 h-2.5 w-full text-lime-400"
  >
    <path
      d="M3 8 C 40 2, 80 3, 120 6 S 180 9, 197 4"
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
    />
  </svg>
);

const Chip = ({ value, label }: { value: string; label: string }) => (
  <li className="rounded-xl border-2 border-brand-200 bg-brand-50 px-3.5 py-2 text-sm font-bold text-ink">
    <span className="mr-1.5 font-extrabold text-brand-700 tabular-nums">
      {value}
    </span>
    {label}
  </li>
);

export const ParentGreeting = ({
  now,
  name,
  summary,
  lastWeek = false,
}: {
  now: Date;
  name: string;
  summary: WeekSummary;
  /** Monday: the summary is about last week, so the label says which days. */
  lastWeek?: boolean;
}) => {
  const { words, homework, streak } = summary;
  return (
    <section
      aria-label="Підсумок тижня"
      className="relative isolate overflow-hidden rounded-card bg-brand-100 bg-size-[auto_100%] bg-right bg-no-repeat text-ink md:bg-[url(/parent/week-banner.png)]"
    >
      {/* Where the picture shows, the text keeps clear of the puppy on the right. */}
      <div className="flex max-w-[34rem] flex-col items-start gap-3 py-8 pr-4 pl-8 sm:pl-10 md:max-w-[min(34rem,calc(100%-18rem))]">
        <p className="rounded-full bg-surface-card px-3 py-1 text-sm font-bold text-brand-700 first-letter:uppercase">
          {lastWeek ? lastWeekLabel(now) : dateFormatter.format(now)}
        </p>
        <h2 className="relative mt-1 font-display text-3xl leading-[1.15] font-bold text-brand-700 sm:text-4xl lg:text-[2rem] min-[1360px]:text-4xl">
          Тиждень {genitiveName(name)}
          <Underline />
        </h2>
        {/* The week's highlight, as the subheading under «Тиждень Соломії». */}
        <p className="mt-2 font-display text-xl leading-snug font-bold text-balance text-ink">
          {summary.headline}
        </p>
        <p className="max-w-[28rem] text-base leading-snug lg:text-sm min-[1360px]:text-base font-semibold text-pretty text-ink-muted">
          {summary.text}
        </p>
        <ul className="mt-1 flex flex-wrap gap-2">
          {words > 0 && (
            <Chip
              value={String(words)}
              label={plural(words, "нове слово", "нові слова", "нових слів")}
            />
          )}
          {homework.total > 0 && (
            <Chip
              value={`${homework.done} з ${homework.total}`}
              label="домашніх"
            />
          )}
          {streak >= 2 && (
            <Chip
              value={`${streak} ${plural(streak, "день", "дні", "днів")}`}
              label="поспіль займається"
            />
          )}
        </ul>
      </div>
    </section>
  );
};
