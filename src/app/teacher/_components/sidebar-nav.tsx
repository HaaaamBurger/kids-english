"use client";

import { BookOpen, Library, UsersRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  isActive: (path: string) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/teacher",
    label: "Мої групи",
    icon: UsersRound,
    isActive: (path) =>
      path === "/teacher" ||
      path.startsWith("/teacher/groups") ||
      path.startsWith("/teacher/inbox"),
  },
  {
    href: "/teacher/books",
    label: "Мої книги",
    icon: BookOpen,
    isActive: (path) =>
      path.startsWith("/teacher/books") || path.startsWith("/teacher/units"),
  },
  {
    href: "/library",
    label: "Бібліотека",
    icon: Library,
    isActive: () => false,
  },
];

/** "Вхідні" lives as an icon button on the dashboard, not in this list. */
export const SidebarNav = () => <SidebarNavLinks pathname={usePathname()} />;

type SidebarNavLinksProps = { pathname: string };

export const SidebarNavLinks = ({ pathname }: SidebarNavLinksProps) => (
  <nav aria-label="Кабінет вчителя" className="flex flex-col gap-1">
    {NAV_ITEMS.map((item) => {
      const active = item.isActive(pathname);
      const Icon = item.icon;
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-full px-4 py-3 text-base font-bold transition-colors focus-visible:outline-none focus-visible:shadow-focus",
            active
              ? "bg-brand-100 text-brand-800"
              : "text-ink-muted hover:bg-surface-muted hover:text-ink",
          )}
        >
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-full",
              active
                ? "bg-brand-600 text-white"
                : "bg-surface-muted text-ink-muted",
            )}
          >
            <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
          </span>
          {item.label}
        </Link>
      );
    })}
  </nav>
);
