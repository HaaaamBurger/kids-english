"use client";

import { ArrowLeft } from "lucide-react";
import type { PresentationTheme, SlideCardTone, SlidePattern } from "@/lib/teacher-store";
import { isFestiveTheme, slidePaperStyle } from "./slide-patterns";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { FitToHeight } from "./fit-to-height";
import { useLayoutEffect, type CSSProperties, type ReactNode } from "react";
import type { Exit } from "@/app/play/[groupId]/lesson/[lessonId]/lesson-runner";
import { CHRISTMAS_THEME, ChristmasBackdrop, ChristmasStickers } from "./christmas-stickers";
import { BRAND_THEME, BrandScene, type SlideScene } from "./brand-scenes";
import { FestiveProvider } from "./slide-theme";

/*
  The calm "lesson" screen for the class: a tinted slide on the theme's backdrop, one accent colour.
  No console, clouds or landscape: those stay with the games, so the explanation is easy to read on a projector.
*/

const BOARD_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-lg font-bold transition-transform focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]";

/** Flat buttons for the lesson screens: the chunky game buttons stay in the games. */
export const BOARD_BUTTON_PRIMARY = `${BOARD_BUTTON} bg-brand-600 text-white hover:bg-brand-700`;
export const BOARD_BUTTON_QUIET = `${BOARD_BUTTON} border-2 border-line-strong bg-surface-card text-ink hover:bg-surface-muted`;

/** A grey row on a slide: one idea per row, centred, like the teacher's own board slides. */
export const BOARD_ROW = "rounded-[16px] bg-surface-muted px-6 py-4 text-center";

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

/**
 * At Christmas the slide is a sheet of tinted holiday paper with a painted fir garland all round it, outside the
 * paper. The paper is as large as the screen allows with the garland still whole round it (11% wider, 16% taller).
 */
const HOLIDAY_CARD = "w-[min(89cqw,152cqh)] rounded-[32px] px-[5.5%] pt-[5%]";
/** The brand slide has no paper: its colour fills the whole screen and the content sits right on it. */
const BRAND_CARD = "w-[min(100cqw,177cqh)] px-16 pt-8";
const BRAND_TOOLBAR =
  "absolute bottom-5 left-12 right-12 z-20 [&_nav>*]:rounded-full [&_nav>*]:border-3 [&_nav>*]:border-ink [&_nav>*]:bg-cream [&_nav>*]:p-1.5";
const HOLIDAY_TOOLBAR = "absolute bottom-[9%] left-[6.5%] right-[6%] z-20";
/** The shadow follows the garland itself, not a box round it. */
const HOLIDAY_SHADOW = "[filter:drop-shadow(0_18px_28px_rgb(0_0_0/0.5))]";

const INK_BUTTON =
  "inline-flex shrink-0 items-center gap-2 rounded-full border-3 border-ink bg-cream px-4 py-1.5 text-base font-bold text-ink transition-colors hover:bg-lime-300 focus-visible:outline-none focus-visible:shadow-focus";

/** A long slide (the song, the games) shrinks this far to fit the card before it may scroll as a last resort. */
const SLIDE_MIN_SCALE = 0.45;

/** On the dark backdrop the way back is see-through, so nothing white sits around the slide. */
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
  pattern,
  cardTone,
  theme,
  scene,
  children,
}: {
  /** Which slide this is: on the brand deck each has its own colour and doodles. */
  scene: SlideScene;
  /** The deck's look, picked in the lesson form; lessons without one get the brand look. */
  theme?: PresentationTheme;
  /** The colour of the slide card's paper. */
  cardTone?: SlideCardTone;
  /** The print on the slide card. */
  pattern?: SlidePattern;
  exit: Exit;
  /** The slide controls (numbers, arrows): shown on the slide card itself, along its bottom edge. */
  toolbar?: ReactNode;
  children: ReactNode;
}) => {
  const isFestive = isFestiveTheme(theme);
  useDeckFontSize();

  return (
    <FestiveProvider value={isFestive}>
      <main
        className="relative isolate flex h-dvh flex-col overflow-hidden p-2"
        style={isFestive ? CHRISTMAS_THEME : BRAND_THEME}
      >
        {isFestive ? <ChristmasBackdrop /> : <BrandScene scene={scene} />}
        {/* Over the corner of the backdrop, so the slide gets the whole height of the screen. */}
        <div className="absolute top-3 left-3 z-30">
          <Link href={exit.href} className={isFestive ? GLASS_BUTTON : INK_BUTTON}>
            <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
            {exit.label}
          </Link>
        </div>
        <FramedSlide
          isFestive={isFestive}
          toolbar={toolbar}
          style={isFestive ? slidePaperStyle(cardTone, pattern) : undefined}
        >
          {children}
        </FramedSlide>
      </main>
    </FestiveProvider>
  );
};

type SlideBodyProps = { toolbar?: ReactNode; children: ReactNode };

/**
 * Every slide, games and the song included, is the same 16:9 card, as large as the screen allows: nothing jumps
 * between slides. A slide with more on it shrinks evenly to fit the card instead of scrolling.
 */
const FramedSlide = ({
  isFestive,
  toolbar,
  style,
  children,
}: SlideBodyProps & { isFestive: boolean; style?: CSSProperties }) => (
  <div
    className={cn(
      "flex min-h-0 flex-1 items-center justify-center [container-type:size]",
      isFestive && HOLIDAY_SHADOW,
    )}
  >
    <div
      className={cn(
        "relative flex aspect-video flex-col",
        isFestive
          ? cn(HOLIDAY_CARD, toolbar ? "pb-[calc(6%+4rem)]" : "pb-[4.5%]")
          : cn(BRAND_CARD, toolbar ? "pb-26" : "pb-10"),
      )}
      style={style}
    >
      {isFestive && <ChristmasStickers />}
      <FitToHeight
        minScale={SLIDE_MIN_SCALE}
        className="relative z-20 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
      >
        {children}
      </FitToHeight>
      {toolbar && <div className={isFestive ? HOLIDAY_TOOLBAR : BRAND_TOOLBAR}>{toolbar}</div>}
    </div>
  </div>
);
