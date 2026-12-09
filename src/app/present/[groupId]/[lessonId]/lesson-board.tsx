import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Exit } from "@/app/play/[groupId]/lesson/[lessonId]/lesson-runner";
import { PixelSticker } from "@/components/pixel-sticker";
import { findSticker, type StickerId } from "@/lib/stickers";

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

export const LessonBoardShell = ({
  exit,
  toolbar,
  decorated = false,
  children,
}: {
  exit: Exit;
  toolbar?: ReactNode;
  /** Stickers on the edges of the slide (the explanation). */
  decorated?: boolean;
  children: ReactNode;
}) => (
  <main className="flex min-h-screen flex-col bg-surface-page p-6 pb-16">
    <div className={`flex flex-wrap items-center gap-4 ${decorated ? "mb-14" : "mb-6"}`}>
      <Link href={exit.href} className={`${BOARD_BUTTON_QUIET} shrink-0`}>
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
        {exit.label}
      </Link>
      {toolbar}
    </div>
    <div className="relative mx-auto my-auto w-full max-w-[1180px] rounded-[24px] border-2 border-line bg-surface-card px-12 py-10">
      {decorated && <EdgeStickers />}
      <div className="relative">{children}</div>
    </div>
  </main>
);
