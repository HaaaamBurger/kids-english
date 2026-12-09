"use client";

import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  House,
  Inbox,
  LogOut,
  RotateCw,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandCubes } from "@/components/brand-mark";
import { signOut, useAuth } from "@/lib/auth-session";
import { cn } from "@/lib/cn";
import { retrySync, useSyncStatus } from "@/lib/db-sync";
import { teacherNotices, unseenNotices } from "@/lib/notifications";
import { useTeacherName } from "@/lib/teacher-name";
import { NameEditor } from "./name-editor";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  isActive: (path: string) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/teacher",
    label: "Головна",
    icon: House,
    isActive: (path) => path === "/teacher",
  },
  {
    href: "/teacher/groups",
    label: "Мої групи",
    icon: UsersRound,
    isActive: (path) => path.startsWith("/teacher/groups"),
  },
  {
    href: "/teacher/books",
    label: "Мої книги",
    icon: BookOpen,
    isActive: (path) =>
      path.startsWith("/teacher/books") || path.startsWith("/teacher/units"),
  },
  {
    href: "/teacher/inbox",
    label: "Вхідні",
    icon: Inbox,
    isActive: (path) => path.startsWith("/teacher/inbox"),
  },
];

/** The cabinet's own top bar: only cabinet sections, plus a way out to the public site. Replaces the old sidebar. */
export const CabinetHeader = () => (
  <CabinetHeaderBar pathname={usePathname()} />
);

/** The bar itself; the layout shows it with an empty path while the real one streams in. */
export const CabinetHeaderBar = ({ pathname }: { pathname: string }) => {
  const state = useTeacherState();
  const isClient = useIsClient();
  const unread = isClient
    ? unseenNotices(teacherNotices(state), state.notificationsSeenAt).length
    : 0;

  return (
    <header className="relative z-30 flex items-center gap-4 py-3 text-ink">
      <Link
        href="/teacher"
        className="flex shrink-0 items-center gap-2.5 rounded-full pr-2 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-lime-300">
          <BrandCubes />
        </span>
        <span className="flex flex-col leading-none">
          <span className="font-display text-xl font-bold">Kids English</span>
          <span className="mt-0.5 text-xs font-bold text-brand-600">
            Кабінет вчителя
          </span>
        </span>
      </Link>

      <nav
        aria-label="Кабінет вчителя"
        className="mx-auto flex items-stretch gap-1 self-stretch"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon, isActive }) => {
          const active = isActive(pathname);
          const badge = href === "/teacher/inbox" && unread > 0 ? unread : 0;
          return (
            <div key={href} className="relative flex items-center">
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
                {badge > 0 && (
                  <span className="flex min-w-5 items-center justify-center rounded-full bg-pink-500 px-1 text-[11px] font-extrabold text-white tabular-nums">
                    {badge > 9 ? "9+" : badge}
                    <span className="sr-only"> нових</span>
                  </span>
                )}
              </Link>
            </div>
          );
        })}
      </nav>

      <Link
        href="/library"
        className="flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-sm font-bold text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
      >
        На сайт
        <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={2.5} />
      </Link>
      <AccountMenu />
    </header>
  );
};

/** «Привіт, …!» with the teacher's email; the menu holds the save status and sign-out. */
const AccountMenu = () => {
  const auth = useAuth();
  const sync = useSyncStatus();
  const isClient = useIsClient();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const signedIn = isClient && auth.status === "teacher";
  const failed = signedIn && sync.kind === "error";
  const teacherName =
    useTeacherName(signedIn ? auth.email : null) || "вчителько";
  const savedName = useTeacherName(signedIn ? auth.email : null);
  const status = !signedIn
    ? isClient && auth.status === "local"
      ? "Дані в цьому браузері"
      : "Увійдіть до бази"
    : sync.kind === "saving"
      ? "Зберігаю…"
      : failed
        ? "Не збереглося"
        : "Усе збережено ✓";

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !menuRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span className="relative">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-lime-200 to-lime-400 font-display text-lg font-bold text-ink"
          >
            {teacherName[0]?.toUpperCase()}
          </span>
          {failed && (
            <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-pink-500 ring-2 ring-surface-card" />
          )}
        </span>
        <span className="flex flex-col items-start leading-tight">
          <span className="text-sm font-bold">Привіт, {teacherName}!</span>
          <span className="max-w-36 truncate text-xs text-ink-muted">
            {failed ? "Не збереглося" : "Вчителька англійської"}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 text-ink-subtle transition-transform",
            open && "rotate-180",
          )}
          strokeWidth={2.5}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-[calc(100%+10px)] right-0 w-72 rounded-2xl bg-surface-card p-2 text-ink shadow-[0_20px_50px_-15px_rgb(30_0_60/0.45)] ring-1 ring-line"
        >
          <p className="px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-ink-subtle uppercase">
            Ваше ім’я
          </p>
          <div className="px-3 pb-3 font-display text-lg font-bold text-ink">
            <NameEditor name={savedName} className="w-44 text-ink" />
          </div>
          {signedIn && (
            <p className="px-3 pb-2 text-sm text-ink-muted">{auth.email}</p>
          )}
          <p className="px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-ink-subtle uppercase">
            Збереження
          </p>
          <p
            role="status"
            className={cn(
              "px-3 pb-2 text-sm font-semibold",
              failed ? "text-ink-danger" : "text-ink-muted",
            )}
          >
            {status}
          </p>
          {failed && (
            <button
              type="button"
              role="menuitem"
              onClick={retrySync}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
            >
              <RotateCw
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.5}
              />
              Повторити
            </button>
          )}
          {signedIn && (
            <button
              type="button"
              role="menuitem"
              onClick={() => void signOut()}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-ink-danger hover:bg-pink-100 focus-visible:outline-none focus-visible:shadow-focus"
            >
              <LogOut aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Вийти
            </button>
          )}
        </div>
      )}
    </div>
  );
};
