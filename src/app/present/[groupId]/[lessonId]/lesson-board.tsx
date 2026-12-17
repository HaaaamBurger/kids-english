"use client";

import { ArrowLeft } from "lucide-react";
import type {
  PresentationTheme,
  SlideCardTone,
  SlidePattern,
} from "@/lib/teacher-store";
import {
  isFestiveTheme,
  slideCardStyle,
  slidePatternStyle,
} from "./slide-patterns";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { FitToHeight } from "./fit-to-height";
import { useLayoutEffect, type CSSProperties, type ReactNode } from "react";
import type { Exit } from "@/app/play/[groupId]/lesson/[lessonId]/lesson-runner";
import { PixelSticker } from "@/components/pixel-sticker";
import { findSticker, type StickerId } from "@/lib/stickers";
import {
  CHRISTMAS_THEME,
  ChristmasBackdrop,
  ChristmasStickers,
} from "./christmas-stickers";

/*
  The calm "lesson" screen for the class: a plain white slide on a plain background, one accent colour.
  No console, clouds or landscape: those stay with the games, so the explanation is easy to read on a projector.
*/

const BOARD_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-lg font-bold transition-transform focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]";

/** Flat buttons for the lesson screens: the chunky game buttons stay in the games. */
export const BOARD_BUTTON_PRIMARY = `${BOARD_BUTTON} bg-brand-600 text-white hover:bg-brand-700`;
export const BOARD_BUTTON_QUIET = `${BOARD_BUTTON} border-2 border-line-strong bg-surface-card text-ink hover:bg-surface-muted`;

/** A grey row on a slide: one idea per row, centred, like the teacher's own board slides. */
export const BOARD_ROW =
  "rounded-[16px] bg-surface-muted px-6 py-4 text-center";

/** Our own 10×10 pixel stickers for the lesson screens (colour keys from PIXEL_COLORS). */
export const LESSON_STICKERS = {
  lightbulb: {
    pixels: [
      "...kkkk...",
      "..kyyyyk..",
      ".kywwyyyk.",
      ".kywyyyyk.",
      ".kyyyyyYk.",
      "..kyyyYk..",
      "...kYYk...",
      "...kssk...",
      "...kssk...",
      "....kk....",
    ],
  },
  speech: {
    pixels: [
      "..........",
      ".kkkkkkkk.",
      "kwwwwwwwwk",
      "kwbbwbbbwk",
      "kwwwwwwwwk",
      "kwbbbwbbwk",
      "kwwwwwwwwk",
      ".kkwkkkkk.",
      "..kwk.....",
      "..kk......",
    ],
  },
} as const;

/** Blocky adventure stickers stuck on the edges of the slide, slightly tilted, like on a printed worksheet. */
const EDGE_STICKERS: { id: StickerId; place: string }[] = [
  { id: "pickaxe", place: "-top-8 -left-9 -rotate-12" },
  { id: "emerald", place: "-top-8 -right-8 rotate-12" },
  { id: "chest", place: "-right-9 -bottom-9 -rotate-6" },
];

const EdgeStickers = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0">
    {EDGE_STICKERS.map(({ id, place }) => {
      const sticker = findSticker(id);
      return sticker ? (
        <PixelSticker
          key={id}
          sticker={sticker}
          className={`absolute size-20 drop-shadow-[0_3px_0_rgb(36_27_51/0.18)] ${place}`}
        />
      ) : null;
    })}
  </div>
);

/**
 * At Christmas the slide is a sheet of tinted holiday paper with a painted fir garland all round it, outside the
 * paper. The paper is as large as the screen allows with the garland still whole round it (11% wider, 16% taller).
 */
const HOLIDAY_CARD = "w-[min(89cqw,152cqh)] rounded-[32px] px-[5.5%] pt-[5%]";
const HOLIDAY_TOOLBAR = "absolute bottom-[9%] left-[6.5%] right-[6%] z-20";
/** The shadow follows the garland itself, not a box round it. */
const HOLIDAY_SHADOW = "[filter:drop-shadow(0_18px_28px_rgb(0_0_0/0.5))]";

/** A long slide (the song, the games) shrinks this far to fit the card before it may scroll as a last resort. */
const SLIDE_MIN_SCALE = 0.45;

/** On the red backdrop the way back is see-through, so nothing white sits around the slide. */
const GLASS_BUTTON =
  "inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-white/30 bg-white/10 px-4 py-2 text-base font-bold text-white backdrop-blur transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:shadow-focus";

/**
 * The deck is drawn for a card about 80rem wide, so the page's rem follows the card's size: on a laptop, a projector
 * or a small shared window every slide looks the same, only larger or smaller, and nothing is cut off.
 */
const DECK_FONT_SIZE = "clamp(8px, min(calc((100vw - 16px) * 0.0111), calc((100vh - 16px) * 0.019)), 24px)";

const useDeckFontSize = () => {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.style.fontSize;
    root.style.fontSize = DECK_FONT_SIZE;
    return () => {
      root.style.fontSize = previous;
    };
  }, []);
};

export const LessonBoardShell = ({
  exit,
  toolbar,
  decorated = false,
  pattern,
  cardTone,
  theme,
  children,
}: {
  /** The deck's look, picked in the lesson form; lessons without one are Christmas. */
  theme?: PresentationTheme;
  /** The colour of the slide card's paper. */
  cardTone?: SlideCardTone;
  /** The print on the holiday slide card. */
  pattern?: SlidePattern;
  exit: Exit;
  /** The slide controls (numbers, arrows): shown on the slide card itself, along its bottom edge. */
  toolbar?: ReactNode;
  /** Stickers on the edges of the slide (the explanation). */
  decorated?: boolean;
  children: ReactNode;
}) => {
  const isFestive = isFestiveTheme(theme);
  useDeckFontSize();

  return (
    <main
      className={`relative isolate flex h-dvh flex-col overflow-hidden p-2 ${isFestive ? "" : "bg-surface-page"}`}
      style={isFestive ? CHRISTMAS_THEME : undefined}
    >
      {isFestive && <ChristmasBackdrop />}
      {/* Over the corner of the backdrop, so the slide gets the whole height of the screen. */}
      <div className="absolute top-3 left-3 z-30">
        <Link
          href={exit.href}
          className={
            isFestive ? GLASS_BUTTON : `${BOARD_BUTTON_QUIET} shrink-0`
          }
        >
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
          {exit.label}
        </Link>
      </div>
      <FramedSlide
        isFestive={isFestive}
        decorated={decorated}
        toolbar={toolbar}
        style={isFestive ? { ...slideCardStyle(cardTone), ...slidePatternStyle(pattern) } : undefined}
      >
        {children}
      </FramedSlide>
    </main>
  );
};

type SlideBodyProps = { toolbar?: ReactNode; children: ReactNode };

/**
 * Every slide, games and the song included, is the same 16:9 card, as large as the screen allows: nothing jumps
 * between slides. A slide with more on it shrinks evenly to fit the card instead of scrolling.
 */
const FramedSlide = ({
  isFestive,
  decorated,
  toolbar,
  style,
  children,
}: SlideBodyProps & { isFestive: boolean; decorated: boolean; style?: CSSProperties }) => (
  <div className={cn("flex min-h-0 flex-1 items-center justify-center [container-type:size]", isFestive && HOLIDAY_SHADOW)}>
    <div
      className={cn(
        "relative flex aspect-video flex-col",
        isFestive
          ? cn(HOLIDAY_CARD, toolbar ? "pb-[calc(6%+4rem)]" : "pb-[4.5%]")
          : cn("w-[min(100cqw,177cqh)] rounded-[24px] border-2 border-line bg-surface-card px-14 pt-8", toolbar ? "pb-32" : "pb-16"),
      )}
      style={style}
    >
      {isFestive ? <ChristmasStickers /> : decorated && <EdgeStickers />}
      <FitToHeight
        minScale={SLIDE_MIN_SCALE}
        className="relative z-20 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
      >
        {children}
      </FitToHeight>
      {toolbar && (
        <div className={isFestive ? HOLIDAY_TOOLBAR : "absolute bottom-16 left-14 right-24 z-20"}>
          {toolbar}
        </div>
      )}
    </div>
  </div>
);
