import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "brand" | "neutral" | "sky" | "success" | "peach" | "lime" | "pink" | "mint";

const TONES: Record<BadgeTone, string> = {
  brand: "bg-brand-100 text-brand-900",
  neutral: "bg-surface-disabled text-ink-muted",
  sky: "bg-sky-100 text-sky-700",
  success: "bg-success-50 text-ink-success",
  peach: "bg-peach-100 text-peach-700",
  lime: "bg-lime-100 text-lime-700",
  pink: "bg-pink-100 text-pink-700",
  mint: "bg-mint-100 text-mint-700",
};

export const Badge = ({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) => (
  <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap", TONES[tone])}>
    {children}
  </span>
);
