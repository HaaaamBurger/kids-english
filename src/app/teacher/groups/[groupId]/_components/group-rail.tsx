"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { cn } from "@/lib/cn";
import { formatSchedule, type Weekday } from "@/lib/schedule";
import type { Group } from "@/lib/teacher-store";

const JS_DAY_TO_WEEKDAY: Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const meetsToday = (group: Group) =>
  (group.scheduleDays ?? []).includes(JS_DAY_TO_WEEKDAY[new Date().getDay()]);

type GroupRailProps = { groups: Group[]; activeId: string };

/**
 * Discord-like column of group avatars: groups with a lesson today on top, the rest below a line.
 * The name and schedule show on hover and keyboard focus.
 */
export const GroupRail = ({ groups, activeId }: GroupRailProps) => {
  const today = groups.filter(meetsToday);
  const others = groups.filter((group) => !meetsToday(group));

  return (
    <nav
      aria-label="Мої групи"
      className="sticky top-6 z-20 hidden w-[72px] shrink-0 md:flex flex-col items-center gap-3 self-start rounded-[28px] border-2 border-white/70 bg-white/70 py-4 backdrop-blur-xl"
    >
      {today.length > 0 && (
        <span className="text-[10px] font-bold tracking-wide text-ink-muted uppercase">Сьогодні</span>
      )}
      {today.map((group) => (
        <RailItem key={group.id} group={group} active={group.id === activeId} today />
      ))}
      {today.length > 0 && others.length > 0 && (
        <span aria-hidden="true" className="h-0.5 w-8 rounded-full bg-line-strong" />
      )}
      {others.map((group) => (
        <RailItem key={group.id} group={group} active={group.id === activeId} />
      ))}
      <Link
        href="/teacher/groups/new"
        aria-label="Нова група"
        className="group/rail relative flex size-12 items-center justify-center rounded-full border-2 border-dashed border-line-strong text-ink-muted transition-[border-radius,color,background-color] hover:rounded-2xl hover:bg-lime-200 hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
      >
        <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
        <RailTip>Нова група</RailTip>
      </Link>
    </nav>
  );
};

type RailItemProps = { group: Group; active: boolean; today?: boolean };

const RailItem = ({ group, active, today = false }: RailItemProps) => {
  const schedule = formatSchedule(group);
  return (
    <Link
      href={`/teacher/groups/${group.id}`}
      aria-current={active ? "page" : undefined}
      className="group/rail relative flex items-center focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute -left-[14px] w-1.5 rounded-r-full bg-brand-600 transition-[height]",
          active ? "h-10" : "h-0 group-hover/rail:h-5",
        )}
      />
      <span
        className={cn(
          "overflow-hidden transition-[border-radius,box-shadow] group-focus-visible/rail:shadow-focus",
          active ? "rounded-2xl ring-[3px] ring-brand-600 ring-offset-2" : "rounded-full group-hover/rail:rounded-2xl",
        )}
      >
        <GroupAvatar avatar={group.avatar} size="sm" className="size-12 rounded-none" />
      </span>
      {today && (
        <span
          aria-hidden="true"
          className="absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full bg-lime-400 ring-2 ring-white"
        />
      )}
      <RailTip>
        <span className="block">{group.name}</span>
        <span className="block text-xs font-semibold text-white/70">
          {today ? "Сьогодні · " : ""}
          {schedule ?? "без розкладу"}
        </span>
      </RailTip>
    </Link>
  );
};

const RailTip = ({ children }: { children: ReactNode }) => (
  <span
    role="tooltip"
    className="pointer-events-none absolute top-1/2 left-[calc(100%+14px)] z-40 -translate-y-1/2 translate-x-1 rounded-xl bg-ink px-3 py-2 text-sm font-bold whitespace-nowrap text-white opacity-0 shadow-lg transition-[opacity,transform] group-hover/rail:translate-x-0 group-hover/rail:opacity-100 group-focus-visible/rail:translate-x-0 group-focus-visible/rail:opacity-100"
  >
    {children}
  </span>
);
