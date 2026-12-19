import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useIsFestive } from "./slide-theme";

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

/** Rows inside the cream card are lilac, so they still stand out on it. */
const ROWS_ON_CREAM = { "--color-surface-card": "var(--color-brand-100)" } as CSSProperties;

/**
 * A lilac card on a slide with a tilted lime tag on its top edge and an emoji tile in the corner, like a sticker on
 * a worksheet; on the brand deck it is cream with an ink outline, like the brandbook's speech bubbles. The grammar parts, the speaking questions, the exit task and the homework all use it.
 */
export const SlideCard = ({
  label,
  emoji,
  labelId,
  heading: Heading = "h3",
  className,
  children,
}: SlideCardProps) => {
  const isFestive = useIsFestive();
  return (
    <div
      className={cn(
        "relative mt-4 flex flex-col gap-6 rounded-[28px] px-10 pt-12 pb-9",
        isFestive ? "bg-brand-50" : "border-4 border-ink bg-cream",
        className,
      )}
      style={isFestive ? undefined : ROWS_ON_CREAM}
    >
      <Heading
        id={labelId}
        className={cn(
          "absolute -top-6 left-8 -rotate-2 rounded-full px-6 py-2 font-display text-3xl font-bold whitespace-nowrap text-ink",
          isFestive ? "bg-lime-300 shadow-[0_5px_0_rgb(0_0_0/0.14)]" : "border-4 border-ink bg-lime-500",
        )}
      >
        {label}
      </Heading>
      <span
        aria-hidden="true"
        className={cn(
          "absolute -top-8 right-8 grid size-20 rotate-6 place-items-center rounded-[24px] text-5xl",
          isFestive ? "bg-white shadow-[0_5px_0_rgb(0_0_0/0.14)]" : "border-4 border-ink bg-lavender",
        )}
      >
        {emoji}
      </span>
      {children}
    </div>
  );
};
