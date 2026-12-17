"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { plural } from "@/lib/plural";
import type { TodaySlot } from "./dashboard-stats";
import { giantFontFamily } from "./giant-font";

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

      <div className="flex max-w-[27rem] flex-col items-start py-10 pl-7 @4xl:max-w-[40rem] @4xl:pl-9">
        <TodayStamp date={date} />
        <h1 className="mt-3 font-display text-4xl leading-[1.1] @4xl:text-5xl font-bold tracking-tight text-balance">
          {name ? `${greeting}, ${name}!` : `${greeting}!`}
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

const todayFormatter = new Intl.DateTimeFormat("uk-UA", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** Today as one quiet line: «Середа, 16 грудня». */
const TodayStamp = ({ date }: { date: number }) => (
  <p className="text-base font-bold text-cream/80 first-letter:uppercase">
    {todayFormatter.format(date)}
  </p>
);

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
