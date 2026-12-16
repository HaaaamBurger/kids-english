"use client";

import {
  ArrowUpRight,
  CalendarDays,
  NotebookPen,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { YapigoLogo } from "@/components/yapigo-logo";
import { GroupAvatar } from "@/components/group-avatar";
import { cn } from "@/lib/cn";
import { parentHref, useChild } from "./parent-data";

type NavItem = { section: string; label: string; icon: LucideIcon };

/** The logo leads to the overview; «Чат», «Словничок» and «Налаштування» still open by their address. */
const NAV_ITEMS: NavItem[] = [
  { section: "homework", label: "Домашні", icon: NotebookPen },
  { section: "lessons", label: "Уроки і відгуки", icon: CalendarDays },
];

/** The parents' cabinet, laid out like the teacher's: a light bar of tabs on top, the section below. */
export const ParentShell = ({ children }: { children: ReactNode }) => {
  const { ready, child } = useChild();
  const pathname = usePathname();

  if (!ready) {
    return <p className="py-20 text-center text-ink-muted">Завантажую…</p>;
  }
  if (!child) return <ChildNotFound />;

  const { student, group } = child;
  const base = parentHref(student.id);

  return (
    <div className="relative isolate min-h-screen px-6 pb-40 lg:px-[120px]">
      <GlassBlobs />
      <div className="mx-auto max-w-[1920px] pt-4">
        <div className="rounded-[28px] bg-surface-card px-5 shadow-[0_10px_30px_-18px_rgb(36_27_51/0.35)] ring-1 ring-line">
          <header className="relative z-30 flex items-center gap-4 py-3 text-ink">
            <Link
              href={base}
              className="flex shrink-0 items-center gap-2.5 rounded-full pr-2 focus-visible:outline-none focus-visible:shadow-focus"
            >
              {/* The same yapigo wordmark as the teacher's bar; the gaps are cut in the card's white. */}
              <YapigoLogo
                background="#ffffff"
                isDecorated={false}
                className="h-12 w-auto"
              />
              <span
                aria-label="Кабінет батьків"
                className="hidden items-center gap-2 text-sm font-bold text-brand-500 xl:flex"
              >
                <span aria-hidden="true" className="h-6 w-px bg-line" />
                parents
              </span>
            </Link>

            <nav
              aria-label="Кабінет батьків"
              className="absolute inset-y-0 left-1/2 flex -translate-x-1/2 items-stretch gap-1"
            >
              {NAV_ITEMS.map(({ section, label, icon: Icon }) => {
                const href = parentHref(student.id, section);
                const active = pathname.startsWith(href);
                return (
                  <div key={section} className="relative flex items-center">
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                        active
                          ? "bg-brand-100 text-brand-800"
                          : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-4.5"
                        strokeWidth={2.25}
                      />
                      {label}
                    </Link>
                  </div>
                );
              })}
            </nav>

            <Link
              href={`/play/${group.id}`}
              title="Відкрити світ дитини"
              className="ml-auto flex shrink-0 items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
            >
              <GroupAvatar
                avatar={student.avatar}
                size="sm"
                className="rounded-full"
              />
              <span className="flex flex-col items-start leading-tight">
                <span className="text-sm font-bold">{student.name}</span>
                <span className="max-w-36 truncate text-xs text-ink-muted">
                  Світ дитини
                </span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 text-ink-subtle"
                strokeWidth={2.5}
              />
            </Link>
          </header>
        </div>
        <main className="mt-8 min-w-0">{children}</main>
      </div>
    </div>
  );
};

const ChildNotFound = () => (
  <main className="flex min-h-screen items-center justify-center p-6">
    <div className={cn(FLAT_CARD, "max-w-md p-7 text-center")}>
      <h1 className="font-display text-2xl font-bold text-ink">
        Не знайшли сторінку дитини
      </h1>
      <p className="mt-2 text-ink-muted">
        Відкрийте особисте посилання, яке надіслала вчителька, на тому ж
        пристрої, де дитина грає.
      </p>
      <Link
        href="/parent"
        className="mt-5 inline-block font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
      >
        До списку дітей
      </Link>
    </div>
  </main>
);

/*
  DESIGN.md §2.1: the cabinets are glass panels over soft colour blobs.
  Nested lists and forms inside them are flat cards (§2.2).
*/

/** Glass panel: radius `panel`, white/75, blur `glass`, the glass glow. */
export const GLASS_PANEL =
  "rounded-[2rem] border-2 border-white bg-white/75 p-6 shadow-[0_10px_30px_-20px_rgb(91_33_182/0.45)] backdrop-blur-xl";

/** Flat card for nested content: white, 2px `line`, no shadow. */
export const FLAT_CARD = "rounded-card border-2 border-line bg-surface-card";

/** Unread counter on a tab: pink pair, white text passes AA on pink-700. */
export const UNREAD_DOT =
  "flex min-w-5 items-center justify-center rounded-full bg-pink-700 px-1 text-xs font-bold text-white tabular-nums";

/**
 * The colour blobs the glass needs underneath, fixed behind the page.
 * Kept barely visible, so the page reads as the teacher cabinet's warm plain background with a hint of tint.
 */
const GlassBlobs = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
  >
    <span className="absolute -top-32 -left-32 size-[30rem] rounded-full bg-brand-200/25 blur-3xl" />
    <span className="absolute top-[35%] -right-32 size-[26rem] rounded-full bg-lime-200/30 blur-3xl" />
    <span className="absolute -bottom-40 left-[30%] size-[28rem] rounded-full bg-pink-100/40 blur-3xl" />
  </div>
);

/** Glass panel with the cabinet's title row: a 40px tinted circle with the icon, then the title. */
export const ParentPanel = ({
  title,
  icon: Icon,
  tone,
  action,
  className,
  titleClassName,
  children,
}: {
  title: string;
  icon: LucideIcon;
  tone: string;
  action?: ReactNode;
  className?: string;
  titleClassName?: string;
  children: ReactNode;
}) => (
  <section
    aria-label={title}
    className={cn("flex flex-col", GLASS_PANEL, className)}
  >
    <div className="mb-4 flex items-center gap-3">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
      </span>
      <h2
        className={cn(
          "font-display text-xl font-bold text-ink",
          titleClassName,
        )}
      >
        {title}
      </h2>
      {action && (
        <div className="ml-auto flex items-center gap-2">{action}</div>
      )}
    </div>
    {children}
  </section>
);
