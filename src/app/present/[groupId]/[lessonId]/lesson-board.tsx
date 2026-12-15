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
import type { CSSProperties, ReactNode } from "react";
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
 * paper. The paper is smaller than the screen to leave the garland room: it is 16% wider and 28% taller than the paper.
 */
/** Text slides (song, explanation) may shrink a bit more than games before they scroll: they're read, not played. */
const OPEN_SLIDE_MIN_SCALE = 0.55;

const HOLIDAY_CARD = "w-[min(86cqw,140cqh,1560px)] rounded-[32px] px-[5.5%] pt-[5%]";
const HOLIDAY_TOOLBAR = "absolute bottom-[9%] left-[6.5%] right-[6%] z-20";
/** The shadow follows the garland itself, not a box round it. */
const HOLIDAY_SHADOW = "[filter:drop-shadow(0_18px_28px_rgb(0_0_0/0.5))]";

/** On the red backdrop the way back is see-through, so nothing white sits around the slide. */
const GLASS_BUTTON =
  "inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-white/30 bg-white/10 px-5 py-2.5 text-lg font-bold text-white backdrop-blur transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:shadow-focus";

export const LessonBoardShell = ({
  exit,
  toolbar,
  decorated = false,
  framed = true,
  openLook = "panel",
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
  /**
   * The 16:9 card with its garland. Off for long screens (the rule, the games): they get the whole screen on a plain
   * panel and scroll there, so nothing is cut off by the frame.
   */
  framed?: boolean;
  /** How an unframed screen looks: a plain panel, or (for the games) a postage stamp with tilted game tags. */
  openLook?: OpenLook;
  children: ReactNode;
}) => {
  const isFestive = isFestiveTheme(theme);
  return (
    <main
      className={`relative isolate flex h-dvh min-h-[560px] flex-col px-4 pt-3 pb-4 ${isFestive ? "" : "bg-surface-page"}`}
      style={isFestive ? CHRISTMAS_THEME : undefined}
    >
      {isFestive && <ChristmasBackdrop />}
      <div className="mb-3 flex items-center gap-4">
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
      {framed ? (
        <FramedSlide
          isFestive={isFestive}
          decorated={decorated}
          toolbar={toolbar}
          style={isFestive ? { ...slideCardStyle(cardTone), ...slidePatternStyle(pattern) } : undefined}
        >
          {children}
        </FramedSlide>
      ) : isFestive && openLook === "stamp" ? (
        <StampSlide toolbar={toolbar}>{children}</StampSlide>
      ) : (
        <OpenSlide
          toolbar={toolbar}
          isFestive={isFestive}
          style={isFestive ? { ...slideCardStyle(cardTone), ...slidePatternStyle(pattern) } : undefined}
        >
          {children}
        </OpenSlide>
      )}
    </main>
  );
};

type SlideBodyProps = { toolbar?: ReactNode; children: ReactNode };

export type OpenLook = "panel" | "stamp";

/** Every framed slide is the same 16:9 card, like a deck, as large as the screen allows: nothing jumps between slides. */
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
          : cn("w-[min(100cqw,177cqh,1760px)] rounded-[24px] border-2 border-line bg-surface-card px-14 pt-8", toolbar ? "pb-32" : "pb-16"),
      )}
      style={style}
    >
      {isFestive ? <ChristmasStickers /> : decorated && <EdgeStickers />}
      {/* A taller slide scrolls inside instead of growing the card. */}
      <div className="relative z-20 min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
      {toolbar && (
        <div className={isFestive ? HOLIDAY_TOOLBAR : "absolute bottom-16 left-14 right-24 z-20"}>
          {toolbar}
        </div>
      )}
    </div>
  </div>
);

/**
 * A long screen on the whole width: a calm panel that scrolls, the slide controls pinned under it. At Christmas it is
 * the same holiday paper as the slides, with the garland round it.
 */
const OpenSlide = ({
  toolbar,
  isFestive,
  style,
  children,
}: SlideBodyProps & { isFestive: boolean; style?: CSSProperties }) => (
  <div className={cn("flex min-h-0 flex-1 flex-col", isFestive && cn("px-[6%] pt-[7vh] pb-[7vh]", HOLIDAY_SHADOW))}>
    <div
      className={cn(
        "relative mx-auto flex min-h-0 w-full max-w-[1760px] flex-1 flex-col rounded-[32px]",
        isFestive ? "" : "overflow-hidden bg-[#fbf3e8] shadow-[0_18px_40px_rgb(66_10_14/0.35)]",
      )}
      style={style}
    >
      {isFestive && <ChristmasStickers />}
      <FitToHeight
        centered={false}
        minScale={OPEN_SLIDE_MIN_SCALE}
        className={cn(
          "relative z-20 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain",
          isFestive ? "px-[8%] pt-16 pb-2" : "px-10 pt-8 pb-6",
        )}
      >
        {children}
      </FitToHeight>
      {toolbar && (
        <div className={cn("relative z-20 py-4", isFestive ? "px-[8%] pb-20" : "border-t-2 border-[#f0e0cc] px-10")}>{toolbar}</div>
      )}
    </div>
  </div>
);

/** Perforated edges like a postage stamp: round bites every 36px along each side. */
const STAMP_EDGE: CSSProperties = {
  maskImage:
    "radial-gradient(12px at 12px 12px, #0000 97%, #000), linear-gradient(#000 0 0)",
  maskPosition: "-18px -18px, 50%",
  maskSize: "36px 36px, calc(100% - 36px) calc(100% - 36px)",
  maskRepeat: "round, no-repeat",
};

/**
 * The games at Christmas: a violet postage stamp with a lime one peeking out under it, cream paper inside, set in the
 * garland's ring with a little dark showing round it, so the stamp's bitten edge stays in view.
 */
const StampSlide = ({ toolbar, children }: SlideBodyProps) => (
  <div className={cn("flex min-h-0 flex-1 flex-col px-[6%] pt-[5vh] pb-[5vh]", HOLIDAY_SHADOW)}>
    <div className="relative mx-auto flex min-h-0 w-full max-w-[1760px] flex-1 flex-col">
      <ChristmasStickers />
      <div className="relative z-20 mx-[4%] my-[3.5%] flex min-h-0 flex-1 flex-col">
        <span aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 rotate-[1.2deg] bg-lime-500" style={STAMP_EDGE} />
        <span aria-hidden="true" className="absolute inset-0 bg-brand-600" style={STAMP_EDGE} />
        <div className="relative m-5 flex min-h-0 flex-1 flex-col rounded-[10px] bg-cream shadow-[0_4px_0_rgb(36_27_51/0.18)]">
          <FitToHeight className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-8 pt-4 pb-2">
            {children}
          </FitToHeight>
          {toolbar && <div className="px-8 pb-3">{toolbar}</div>}
        </div>
      </div>
    </div>
  </div>
);
