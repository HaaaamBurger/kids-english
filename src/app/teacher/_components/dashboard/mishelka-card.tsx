"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { plural } from "@/lib/plural";
import type { TodaySlot } from "./dashboard-stats";
import { giantFontFamily } from "./giant-font";
import { handFontFamily } from "./hand-font";

type MishelkaCardProps = {
  greeting: string;
  name: string;
  date: number;
  slots: TodaySlot[];
  firstGroupId: string | undefined;
};

/** The next step for today: start the ready lesson or prepare one. */
const nextStep = (slots: TodaySlot[], firstGroupId: string | undefined) => {
  const unplanned = slots.find((slot) => !slot.lesson);
  const ready = slots.find((slot) => slot.lesson);
  if (unplanned)
    return {
      href: `/teacher/groups/${unplanned.group.id}/lessons/new?kind=lesson`,
      label: `Підготувати урок «${unplanned.group.name}»`,
    };
  if (ready?.lesson)
    return {
      href: `/present/${ready.group.id}/${ready.lesson.id}`,
      label: `Почати урок «${ready.group.name}»`,
    };
  if (firstGroupId)
    return {
      href: `/teacher/groups/${firstGroupId}/lessons/new?kind=lesson`,
      label: "Зробити урок з юніту",
    };
  return null;
};

const HELP_LINE = "Я поруч, якщо захочете гру чи ідею для домашнього 🐾";

const groupAt = ({ group }: TodaySlot) =>
  `«${group.name}»${group.scheduleTime ? ` о ${group.scheduleTime}` : ""}`;

/** Мішелька's line about today, built from the day's classes. */
const dayLine = (slots: TodaySlot[]) => {
  const [first] = slots;
  if (!first) {
    return "Сьогодні вільний день — гарний час підготуватися наперед. Допоможу 🐾";
  }
  const unplanned = slots.filter((slot) => !slot.lesson).length;
  if (slots.length === 1) {
    return first.lesson
      ? `Сьогодні ${groupAt(first)}, урок уже готовий. ${HELP_LINE}`
      : `Сьогодні ${groupAt(first)}, а уроку ще немає. Допоможу зібрати його з юніту 🐾`;
  }
  const count = `Сьогодні ${slots.length} ${plural(slots.length, "заняття", "заняття", "занять")}, перше — ${groupAt(first)}.`;
  return unplanned === 0
    ? `${count} Усі уроки готові. ${HELP_LINE}`
    : `${count} Ще ${unplanned} ${plural(unplanned, "урок", "уроки", "уроків")} без плану — допоможу зібрати 🐾`;
};

/** The home's hero: flat Мішелька on a violet brand backdrop; she sums up the day; one button — the next lesson. */
export const MishelkaCard = ({
  greeting,
  name,
  date,
  slots,
  firstGroupId,
}: MishelkaCardProps) => {
  const step = nextStep(slots, firstGroupId);

  return (
    <section
      aria-label="Мішелька, ваша помічниця"
      className="@container relative isolate flex min-h-[22rem] items-center overflow-hidden rounded-[2.25rem] bg-brand-600 text-cream"
    >
      <GiantWord />
      <HeroArt />
      <LeftDoodles />

      <div className="flex max-w-[27rem] flex-col items-start py-10 pl-7 @4xl:max-w-[40rem] @4xl:pl-9">
        <TodayStamp date={date} />
        <h1 className="mt-6 font-display text-4xl leading-[1.1] @4xl:text-5xl font-bold tracking-tight text-balance">
          {greeting}
          {name ? (
            <>
              ,{" "}
              <span
                style={{ fontFamily: handFontFamily }}
                className="relative inline-block -rotate-3 text-[1.35em] leading-none text-lime-500"
              >
                {name}
                <HandCircle />
              </span>
              !
            </>
          ) : (
            "!"
          )}{" "}
          <span aria-hidden="true" className="inline-block text-[0.8em]">
            👋
          </span>
        </h1>
        <p className="mt-4 max-w-[21rem] @4xl:max-w-[27rem] text-base leading-relaxed @4xl:text-lg font-semibold text-pretty text-cream/85">
          {dayLine(slots)}
        </p>
        {step && (
          <Link
            href={step.href}
            className="group mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-lime-500 px-5 font-bold text-ink shadow-[0_5px_0_rgb(0_0_0/0.16)] transition-transform hover:-translate-y-0.5 hover:bg-lime-400 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
          >
            {step.label}
            <ArrowRight
              aria-hidden="true"
              className="size-5 transition-transform group-hover:translate-x-0.5"
              strokeWidth={2.5}
            />
          </Link>
        )}
      </div>
    </section>
  );
};

const weekdayFormatter = new Intl.DateTimeFormat("uk-UA", { weekday: "long" });
const dayMonthFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

/** Today as a tilted tear-off calendar leaf (day and month) beside the weekday. */
const TodayStamp = ({ date }: { date: number }) => {
  const parts = dayMonthFormatter.formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value;
  const month = parts.find((part) => part.type === "month")?.value;

  return (
    <p className="flex items-center gap-3">
      <span className="flex min-w-16 -rotate-6 flex-col items-center overflow-hidden rounded-2xl border-2 border-ink bg-cream text-ink shadow-[0_3px_0_var(--color-ink)]">
        <span className="w-full bg-lime-500 px-2 py-0.5 text-center text-[0.65rem] font-extrabold tracking-wide border-b-2 border-ink">
          {month}
        </span>
        <span className="py-0.5 font-display text-2xl leading-tight font-bold tabular-nums">
          {day}
        </span>
      </span>
      <span className="font-display text-xl font-bold text-cream first-letter:uppercase">
        {weekdayFormatter.format(date)}
      </span>
    </p>
  );
};

const SCENE_ART = "/teacher/hero-mascots-art.webp";

/**
 * The hero's art on a transparent background, so the giant «yap» shows through: soft rays fanning out from waving
 * Мішелька, a flat peach shape behind her, a "hello!" bubble and Зірка peeking from the corner.
 */
const HeroArt = () => (
  <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden aspect-[1792/768] md:block">
    {/* eslint-disable-next-line @next/next/no-img-element -- static brand illustration */}
    <img
      src={SCENE_ART}
      alt="Мішелька махає лапкою і каже «hello!», у куті визирає Зірка"
      className="size-full"
    />
  </div>
);

/** The brand name as a giant tone-on-tone word along the bottom, cropped by the card's edge, as in the brandbook. */
const GiantWord = () => (
  <p
    aria-hidden="true"
    style={{ fontFamily: giantFontFamily }}
    className="pointer-events-none absolute -bottom-10 -left-4 -z-20 text-[15rem] leading-[0.82] tracking-[-0.02em] whitespace-nowrap text-[#a42bff] select-none"
  >
    yapigo
  </p>
);

const SUNBURST_RAYS = Array.from({ length: 14 }, (_, i) => (i * 360) / 14);

/** A few brand doodles on the text side, so the decor isn't all piled up around Мішелька. */
const LeftDoodles = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 -z-10 hidden md:block"
  >
    <svg
      viewBox="-24 -24 48 48"
      className="absolute top-6 left-[18rem] size-11 stroke-[#ffb27a]"
    >
      {SUNBURST_RAYS.map((deg) => (
        <path
          key={deg}
          d="M10 0H21"
          strokeWidth="2.6"
          strokeLinecap="round"
          transform={`rotate(${deg})`}
        />
      ))}
    </svg>
    <svg
      viewBox="0 0 260 100"
      fill="none"
      className="absolute -bottom-6 -left-4 w-60 stroke-[#ff7ab8]"
    >
      <path
        d="M-10 92C30 30 70 104 112 62S184 8 236 74"
        strokeWidth="16"
        strokeLinecap="round"
      />
    </svg>
  </div>
);

/** A loose hand-drawn ellipse around the accent word, like the circled words on the brand posters. */
const HandCircle = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 80"
    preserveAspectRatio="none"
    className="pointer-events-none absolute -inset-x-3 -inset-y-1.5 h-[calc(100%+0.75rem)] w-[calc(100%+1.5rem)] overflow-visible"
  >
    <path
      d="M150 8C96 -2 18 6 6 38c-10 30 70 42 128 36 52-6 70-30 54-52-12-16-58-20-94-14"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);
