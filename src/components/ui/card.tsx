import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export const Card = ({ className, ...props }: ComponentProps<"section">) => (
  <section className={cn("rounded-card bg-surface-card p-7 border-2 border-line", className)} {...props} />
);

type CardHeaderProps = { title: string; hint?: string };

export const CardHeader = ({ title, hint }: CardHeaderProps) => (
  <header className="mb-5">
    <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
    {hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
  </header>
);
