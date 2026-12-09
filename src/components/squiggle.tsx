import { cn } from "@/lib/cn";

type SquiggleVariant = "wave" | "loop";

const PATHS: Record<SquiggleVariant, string> = {
  wave: "M6 70 C 30 20, 60 20, 70 55 S 110 95, 130 45 S 170 5, 194 40",
  loop: "M10 90 C 40 90, 60 20, 100 25 C 140 30, 130 85, 95 80 C 60 75, 90 15, 190 10",
};

type SquiggleProps = { variant?: SquiggleVariant; className?: string };

/** Decorative playful stroke for cards. Colour comes from `text-*` on the element. */
export const Squiggle = ({ variant = "wave", className }: SquiggleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 100"
    fill="none"
    className={cn("pointer-events-none absolute", className)}
  >
    <path d={PATHS[variant]} stroke="currentColor" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
