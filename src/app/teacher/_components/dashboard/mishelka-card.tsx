"use client";

import { ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { plural } from "@/lib/plural";
import type { TodaySlot } from "./dashboard-stats";
import { MishelkaChat } from "./mishelka-chat";

type MishelkaCardProps = {
  greeting: string;
  name: string;
  dateLabel: string;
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

/** The home's hero: a picture of Мішелька on her snowy block island; she asks about the day; two buttons — talk to her, or the next lesson. */
export const MishelkaCard = ({
  greeting,
  name,
  dateLabel,
  slots,
  firstGroupId,
}: MishelkaCardProps) => {
  const [chatOpen, setChatOpen] = useState(false);
  const step = nextStep(slots, firstGroupId);

  return (
    <section
      aria-label="Мішелька, ваша помічниця"
      className="relative isolate flex min-h-[22rem] items-center overflow-hidden rounded-[2.25rem] bg-[linear-gradient(180deg,#a4d1fd_0%,#cce8fe_50%,#dfeafb_100%)] text-ink"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- generated winter picture with Мішелька */}
      <img
        src="/teacher/hero-mishelka-newyear.webp"
        alt="Мішелька в новорічній шапці сидить на сніжному острові з блоків"
        className="absolute inset-y-0 right-0 -z-10 h-full w-auto max-w-none [mask-image:linear-gradient(90deg,transparent,black_18%)]"
      />

      <div className="flex max-w-[40rem] flex-col items-start gap-4 py-10 pl-12">
        <p className="rounded-full bg-white/80 px-3 py-1 text-sm font-bold text-sky-700 first-letter:uppercase">
          {dateLabel}
        </p>
        <h1 className="font-display text-4xl leading-[1.1] font-bold text-balance">
          {greeting}
          {name ? (
            <>
              , <span className="text-brand-600">{name}</span>!
            </>
          ) : (
            "!"
          )}{" "}
          <span aria-hidden="true">👋</span>
        </h1>
        <p className="max-w-[30rem] text-xl leading-snug font-semibold text-pretty text-ink-muted">
          {dayLine(slots)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3 font-bold text-white shadow-[0_10px_20px_-10px_rgb(91_33_182/0.7)] transition-transform hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
          >
            <MessageCircle aria-hidden="true" className="size-5" strokeWidth={2.5} />
            Написати Мішельці
          </button>
          {step && (
            <Link
              href={step.href}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-bold text-brand-800 shadow-sm transition-transform hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
            >
              {step.label}
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </Link>
          )}
        </div>
      </div>

      <MishelkaChat open={chatOpen} onClose={() => setChatOpen(false)} slots={slots} />
    </section>
  );
};
