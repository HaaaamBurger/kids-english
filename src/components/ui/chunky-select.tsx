"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

export type ChunkyOption = { value: string; label: ReactNode; icon?: ReactNode };

type ChunkySelectProps = {
  value: string;
  options: ChunkyOption[];
  onChange: (value: string) => void;
  /** Read by screen readers; shown only when `showLabel`. */
  label: string;
  showLabel?: boolean;
  /** "field": a block on a white panel. "ribbon": plain text inside the gold game ribbon. "compact": a small lilac block. */
  look?: "field" | "ribbon" | "compact";
  className?: string;
};

/** The list opens down and scrolls inside; only with less room than this does it open above the button. */
const MIN_LIST_ROOM_PX = 200;
const MAX_LIST_HEIGHT_PX = 420;
const LIST_GAP_PX = 8;

/**
 * A dropdown in the game's chunky look, instead of the system list (which looks different on
 * every device). A button opens a list of options: arrows move, Enter picks, Escape closes.
 */
export const ChunkySelect = ({
  value,
  options,
  onChange,
  label,
  showLabel = false,
  look = "field",
  className,
}: ChunkySelectProps) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // The list goes to the top of the page: games with 3D cards would otherwise paint over it.
  const [place, setPlace] = useState<{ top?: number; bottom?: number; left: number; minWidth: number; maxHeight: number; centered: boolean } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !listRef.current?.contains(target)) setOpen(false);
    };
    const close = () => setOpen(false);
    // The page moved under the list: close it. Scrolling the long list itself is fine.
    const closeOnPageScroll = (event: Event) => {
      if (event.target !== listRef.current) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", closeOnPageScroll, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", closeOnPageScroll, true);
    };
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.querySelector(`#${CSS.escape(`${id}-${active}`)}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  const show = () => {
    const box = buttonRef.current?.getBoundingClientRect();
    if (!box) return;
    const roomBelow = window.innerHeight - box.bottom;
    const opensUp = roomBelow < MIN_LIST_ROOM_PX && box.top > roomBelow;
    const room = (opensUp ? box.top : roomBelow) - 2 * LIST_GAP_PX;
    setPlace({
      ...(opensUp ? { bottom: window.innerHeight - box.top + LIST_GAP_PX } : { top: box.bottom + LIST_GAP_PX }),
      maxHeight: Math.min(MAX_LIST_HEIGHT_PX, room),
      left: look === "ribbon" ? box.left + box.width / 2 : box.left,
      minWidth: box.width,
      centered: look === "ribbon",
    });
    setActive(selectedIndex);
    setOpen(true);
  };
  const pick = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onListKey = (event: KeyboardEvent) => {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key] ?? active);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pick(active);
    } else if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    }
  };

  return (
    <div ref={rootRef} className={cn("relative flex flex-col items-center gap-2", className)}>
      {showLabel && (
        <span id={`${id}-label`} className="font-bold text-ink">
          {label}
        </span>
      )}
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={showLabel ? undefined : label}
        aria-labelledby={showLabel ? `${id}-label ${id}-button` : undefined}
        id={`${id}-button`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show();
          }
        }}
        className={cn(
          "inline-flex max-w-full cursor-pointer items-center gap-2 font-display font-bold focus-visible:outline-none",
          look === "compact" &&
            "justify-between rounded-[16px] border-[3px] border-b-[6px] border-brand-300 bg-brand-100 px-4 py-1.5 text-lg text-brand-900 transition-transform focus-visible:shadow-focus active:translate-y-0.5",
          look === "field" &&
            "min-w-72 justify-between rounded-[18px] border-[3px] border-b-[6px] border-ink/15 bg-surface-card px-5 py-2.5 text-xl text-ink transition-transform focus-visible:shadow-focus active:translate-y-0.5",
          look === "ribbon" && "text-xl text-gold-800",
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {selected?.icon && <span aria-hidden="true">{selected.icon}</span>}
          {selected?.label}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-5 shrink-0 transition-transform", open && "rotate-180")}
          strokeWidth={2.75}
        />
      </button>
      {open && place && createPortal(
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          tabIndex={0}
          aria-label={label}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={onListKey}
          style={{ top: place.top, bottom: place.bottom, left: place.left, minWidth: place.minWidth, maxHeight: place.maxHeight }}
          className={cn(
            "fixed z-[1000] flex flex-col gap-1 overflow-y-auto rounded-[20px] border-[3px] border-b-[6px] border-ink/15 bg-surface-card p-1.5 text-left whitespace-nowrap shadow-[0_18px_40px_-12px_rgb(30_20_60/0.35)] focus:outline-none",
            place.centered && "-translate-x-1/2",
          )}
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex;
            return (
              <li
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-selected={isSelected}
                onPointerEnter={() => setActive(index)}
                onClick={() => pick(index)}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-3 rounded-[14px] px-4 py-2.5 font-display text-lg font-bold",
                  isSelected ? "bg-brand-100 text-brand-900" : "text-ink",
                  index === active && !isSelected && "bg-surface-muted",
                  index === active && "outline-2 outline-offset-[-2px] outline-brand-500",
                )}
              >
                {option.icon && (
                  <span aria-hidden="true" className="w-7 text-center text-2xl">
                    {option.icon}
                  </span>
                )}
                <span className="flex-1">{option.label}</span>
                <Check
                  aria-hidden="true"
                  className={cn("size-5 shrink-0", !isSelected && "invisible")}
                  strokeWidth={3}
                />
              </li>
            );
          })}
        </ul>,
        document.body,
      )}
    </div>
  );
};
