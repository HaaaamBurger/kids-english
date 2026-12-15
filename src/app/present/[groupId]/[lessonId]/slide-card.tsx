import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type SlideCardProps = {
  /** The lime tag stuck on the card's top edge. */
  label: ReactNode;
  /** The big emoji on a white tile in the card's top-right corner. Decorative. */
  emoji: string;
  /** For aria-labelledby on the section around the card. */
  labelId?: string;
  /** The tag's heading level, to fit the slide's outline. */
  heading?: "h2" | "h3";
  className?: string;
  children: ReactNode;
};

/**
 * A lilac card on a slide with a tilted lime tag on its top edge and an emoji tile in the corner, like a sticker on
 * a worksheet. The grammar parts, the speaking questions, the exit task and the homework all use it.
 */
export const SlideCard = ({ label, emoji, labelId, heading: Heading = "h3", className, children }: SlideCardProps) => (
  <div className={cn("relative mt-4 flex flex-col gap-6 rounded-[28px] bg-brand-50 px-10 pt-12 pb-9", className)}>
    <Heading
      id={labelId}
      className="absolute -top-6 left-8 -rotate-2 rounded-full bg-lime-300 px-6 py-2 font-display text-3xl font-bold whitespace-nowrap text-ink shadow-[0_5px_0_rgb(0_0_0/0.14)]"
    >
      {label}
    </Heading>
    <span
      aria-hidden="true"
      className="absolute -top-8 right-8 grid size-20 rotate-6 place-items-center rounded-[24px] bg-white text-5xl shadow-[0_5px_0_rgb(0_0_0/0.14)]"
    >
      {emoji}
    </span>
    {children}
  </div>
);
