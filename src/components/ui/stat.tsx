import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A number tile: a white card with an optional icon, the value, its label and a small note.
 * `as="li"` when the tiles form a list (put them in a <ul>).
 */
export const Stat = ({
  icon,
  label,
  note,
  tone = "default",
  as: Tag = "div",
  children,
}: {
  icon?: ReactNode;
  label: ReactNode;
  note?: ReactNode;
  /** "pink" for a number that needs attention (missed deadlines). */
  tone?: "default" | "pink";
  as?: "div" | "li";
  children: ReactNode;
}) => (
  <Tag className="flex flex-col gap-1 rounded-card border-2 border-line bg-surface-card p-5">
    {icon && (
      <span aria-hidden="true" className="text-2xl">
        {icon}
      </span>
    )}
    <span
      className={cn(
        "font-display text-2xl font-bold tabular-nums",
        tone === "pink" ? "text-pink-700" : "text-ink",
      )}
    >
      {children}
    </span>
    <span className="text-sm text-ink-muted">{label}</span>
    {note && (
      <span className="text-xs font-semibold text-ink-subtle">{note}</span>
    )}
  </Tag>
);
