"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { BrandCubes } from "@/components/brand-mark";
import { useAuth } from "@/lib/auth-session";
import { useIsClient } from "@/lib/teacher-store";

/**
 * The Library's own top bar, floating over the page: the logo on the left,
 * the teacher's account chip on the right that opens her cabinet.
 */
export const SiteHeader = () => {
  const auth = useAuth();
  const isClient = useIsClient();
  const email = isClient && auth.status === "teacher" ? auth.email : "";

  return (
    <header className="sticky top-3 z-30 mx-auto flex max-w-6xl items-center justify-between gap-6 rounded-full border-2 border-white/70 bg-white/75 py-2 pr-2 pl-3 shadow-[0_10px_40px_-12px_rgb(82_0_154/0.25)] backdrop-blur-xl">
      <Link
        href="/library"
        className="flex items-center gap-3 rounded-full pr-3 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-lime-300">
          <BrandCubes />
        </span>
        <span className="font-display text-xl leading-none font-bold text-ink">
          Kids English
        </span>
      </Link>

      <Link
        href="/teacher"
        className="group flex items-center gap-3 rounded-full bg-ink py-1.5 pr-1.5 pl-1.5 text-white transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:shadow-focus"
      >
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 font-display text-lg font-bold"
        >
          {(email[0] ?? "В").toUpperCase()}
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-bold">Мій кабінет</span>
          <span className="max-w-44 truncate text-xs text-white/60">
            {email || "Групи, уроки, домашні"}
          </span>
        </span>
        <span className="flex size-10 items-center justify-center rounded-full bg-lime-300 text-ink transition-transform group-hover:rotate-45">
          <ArrowUpRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
        </span>
      </Link>
    </header>
  );
};
