"use client";

import { ChevronDown, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type FieldProps = {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

export const Field = ({ label, htmlFor, hint, error, children }: FieldProps) => (
  <div className="flex flex-col gap-2">
    <label htmlFor={htmlFor} className="text-sm font-bold text-ink">
      {label}
    </label>
    {children}
    {error ? (
      <p id={`${htmlFor}-error`} className="text-sm font-semibold text-ink-danger">
        {error}
      </p>
    ) : (
      hint && (
        <p id={`${htmlFor}-hint`} className="text-sm text-ink-subtle">
          {hint}
        </p>
      )
    )}
  </div>
);

const CONTROL =
  "w-full rounded-block border-2 border-line-control bg-surface-muted px-4 py-3 font-semibold text-base text-ink placeholder:font-medium placeholder:text-ink-subtle focus:border-brand-500 focus:bg-surface-card focus:shadow-focus focus:outline-none aria-invalid:border-ink-danger";

/** Decorative icon sitting inside the left edge of a control. */
const ControlIcon = ({ icon: Icon, top = false }: { icon: LucideIcon; top?: boolean }) => (
  <Icon
    aria-hidden="true"
    strokeWidth={2.25}
    className={cn(
      "pointer-events-none absolute left-4 size-5 text-brand-600",
      top ? "top-3.5" : "top-1/2 -translate-y-1/2",
    )}
  />
);

type WithIcon = { icon?: LucideIcon };

export const TextInput = ({ className, icon, ...props }: ComponentProps<"input"> & WithIcon) => (
  <div className="relative">
    {icon && <ControlIcon icon={icon} />}
    <input className={cn(CONTROL, icon && "pl-12", className)} {...props} />
  </div>
);

export const TextArea = ({ className, icon, ...props }: ComponentProps<"textarea"> & WithIcon) => (
  <div className="relative">
    {icon && <ControlIcon icon={icon} top />}
    <textarea className={cn(CONTROL, "min-h-36 resize-y", icon && "pl-12", className)} {...props} />
  </div>
);

/** Rough height of an open list (6 rows) plus a gap, so it fits under the field. */
const PICKER_ROOM_PX = 320;
const OPEN_KEYS = new Set(["Enter", " ", "ArrowDown", "ArrowUp"]);

/**
 * Chrome flips the list above the field when there's no room below.
 * Scrolling the page a little before it opens keeps the list under the field.
 */
const makeRoomBelow = (select: HTMLSelectElement) => {
  const roomBelow = window.innerHeight - select.getBoundingClientRect().bottom;
  if (roomBelow < PICKER_ROOM_PX) window.scrollBy({ top: PICKER_ROOM_PX - roomBelow, behavior: "instant" });
};

export const Select = ({ className, icon, onPointerDown, onKeyDown, ...props }: ComponentProps<"select"> & WithIcon) => (
  <div className="relative">
    {icon && <ControlIcon icon={icon} />}
    <select
      className={cn(CONTROL, "custom-select cursor-pointer appearance-none pr-10", icon && "pl-12", className)}
      onPointerDown={(event) => {
        makeRoomBelow(event.currentTarget);
        onPointerDown?.(event);
      }}
      onKeyDown={(event) => {
        if (OPEN_KEYS.has(event.key)) makeRoomBelow(event.currentTarget);
        onKeyDown?.(event);
      }}
      {...props}
    />
    <ChevronDown
      aria-hidden="true"
      strokeWidth={2.5}
      className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-ink-subtle"
    />
  </div>
);
