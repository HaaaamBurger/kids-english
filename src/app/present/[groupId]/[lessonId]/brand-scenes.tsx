import type { CSSProperties, ReactNode } from "react";
import { giantFontFamily } from "@/app/teacher/_components/dashboard/giant-font";
import type { ScenarioStageId } from "@/lib/lesson-scenario";
import { CurvedArrow, Curls, DoodleBoard, Loops, Noodle, Sparkle, Spiral, Sun } from "./brand-doodles";

const VIOLET = "var(--color-brand-600)";
const LIME = "var(--color-lime-500)";
const LAVENDER = "var(--color-lavender)";
const PINK = "var(--color-poster-pink)";
const PEACH = "var(--color-poster-peach)";
const CREAM = "var(--color-cream)";
const INK = "var(--color-ink)";

/**
 * On the brand slides the cards are cream with an ink outline and the letters are the brandbook's heavy Nunito. Only
 * the tokens are swapped, so every slide and game under the root follows.
 */
export const BRAND_THEME = {
  "--color-surface-card": CREAM,
  "--color-surface-muted": "var(--color-lava-200)",
  "--color-line": INK,
  "--color-line-strong": INK,
  "--color-ink-muted": "color-mix(in srgb, var(--color-ink) 82%, transparent)",
  "--font-display": "var(--font-sans)",
  "--font-weight-bold": "900",
  // Nunito's space is narrow next to emoji.
  wordSpacing: "0.1em",
} as CSSProperties;

export type SlideScene = "cover" | "words" | "finish" | ScenarioStageId;

type Scene = {
  background: string;
  /** The giant word behind the content, a shade of the background itself. */
  word: string;
  doodles: ReactNode;
};

/** Like the brandbook's stories: every slide has its own juicy colour, a giant word, one or two noodles and scribbles. */
const SCENES: Record<SlideScene, Scene> = {
  cover: {
    background: VIOLET,
    word: "yap",
    doodles: (
      <>
        <Noodle d="M-40 700 C200 560 360 900 660 800 S1180 640 1680 860" color={LIME} width={62} />
        <Noodle
          d="M1400 -40 C1320 110 1580 170 1500 320 C1450 420 1580 460 1660 420"
          color={PINK}
          width={52}
        />
        <Sun x={1120} y={120} scale={0.85} color={LIME} />
        <Spiral x={700} y={110} scale={1.7} color={CREAM} />
        <Loops x={1330} y={700} scale={1} color={CREAM} />
        <Sparkle x={120} y={230} scale={1.5} color={LIME} />
        <Sparkle x={800} y={640} scale={1.2} color={CREAM} />
      </>
    ),
  },
  words: {
    background: LIME,
    word: "words",
    doodles: (
      <>
        <Noodle
          d="M1660 80 C1420 110 1600 300 1480 400 C1400 470 1580 560 1540 700"
          color={VIOLET}
          width={58}
        />
        <Sun x={60} y={730} scale={1.5} color={CREAM} />
        <Loops x={240} y={110} scale={1.1} color={INK} />
        <Curls x={1230} y={690} scale={1.5} color={INK} />
        <Sparkle x={1350} y={180} scale={1.3} color={INK} />
      </>
    ),
  },
  explain: {
    background: LAVENDER,
    word: "aha!",
    doodles: (
      <>
        <Noodle d="M-40 560 C120 500 60 800 320 760 S620 900 760 960" color={LIME} width={58} />
        <Sun x={1500} y={700} scale={1} color={VIOLET} />
        <Spiral x={1420} y={150} scale={1.6} color={INK} />
        <Curls x={150} y={150} scale={1.6} color={INK} />
      </>
    ),
  },
  song: {
    background: PINK,
    word: "la la",
    doodles: (
      <>
        <Noodle d="M-40 720 C160 600 260 860 520 780 S820 820 900 960" color={VIOLET} width={56} />
        <Noodle d="M1660 60 C1500 60 1600 240 1480 300" color={LIME} width={48} />
        <Loops x={170} y={130} scale={1.2} color={INK} />
        <Sparkle x={1500} y={620} scale={1.4} color={CREAM} />
      </>
    ),
  },
  warmup: {
    background: PINK,
    word: "hey!",
    doodles: (
      <>
        <Noodle d="M-40 700 C160 560 300 860 560 740 S1000 760 1100 960" color={VIOLET} width={56} />
        <Sun x={1480} y={170} scale={1} color={CREAM} />
        <Loops x={170} y={130} scale={1.2} color={INK} />
      </>
    ),
  },
  games: {
    background: PEACH,
    word: "play",
    doodles: (
      <>
        <Noodle d="M1660 500 C1480 440 1600 700 1420 700 S1260 860 1300 960" color={PINK} width={56} />
        <Noodle d="M-40 180 C100 160 40 330 -30 380" color={VIOLET} width={48} />
        <Sun x={1500} y={150} scale={0.95} color={CREAM} />
        <Curls x={130} y={620} scale={1.5} color={INK} />
      </>
    ),
  },
  speaking: {
    background: PINK,
    word: "talk",
    doodles: (
      <>
        <Noodle d="M-40 640 C140 540 160 800 400 740 S700 860 760 960" color={VIOLET} width={58} />
        <Spiral x={1400} y={150} scale={1.6} color={INK} />
        <CurvedArrow x={150} y={170} scale={0.9} color={INK} />
        <Sparkle x={1500} y={560} scale={1.4} color={LIME} />
      </>
    ),
  },
  exit: {
    background: LIME,
    word: "bye!",
    doodles: (
      <>
        <Noodle d="M1660 560 C1440 500 1560 760 1340 740 S1160 860 1140 960" color={VIOLET} width={58} />
        <Sun x={110} y={720} scale={1.3} color={CREAM} />
        <Loops x={210} y={130} scale={1.1} color={INK} />
      </>
    ),
  },
  review: {
    background: LAVENDER,
    word: "good!",
    doodles: (
      <>
        <Noodle d="M1660 560 C1440 500 1560 760 1340 740 S1160 860 1140 960" color={LIME} width={56} />
        <Spiral x={180} y={150} scale={1.6} color={INK} />
      </>
    ),
  },
  finish: {
    background: LAVENDER,
    word: "wooow",
    doodles: (
      <>
        <Noodle d="M-40 660 C180 540 240 880 520 780 S900 860 1000 960" color={LIME} width={62} />
        <Sun x={1500} y={130} scale={0.95} color={VIOLET} />
        <Loops x={190} y={120} scale={1.2} color={INK} />
        <Sparkle x={900} y={130} scale={1.4} color={VIOLET} />
      </>
    ),
  },
};

/** The giant word always spans the slide, whatever its length. */
const WORD_SPAN = 1640;

export const BrandScene = ({ scene }: { scene: SlideScene }) => {
  const { background, word, doodles } = SCENES[scene];
  return (
    <div className="pointer-events-none fixed inset-0 -z-10" style={{ backgroundColor: background }}>
      <DoodleBoard>
        <text
          x="800"
          y="660"
          textAnchor="middle"
          textLength={WORD_SPAN}
          lengthAdjust="spacingAndGlyphs"
          fontSize="620"
          fontFamily={giantFontFamily}
          fill={`color-mix(in srgb, ${background} 82%, white)`}
        >
          {word}
        </text>
        {doodles}
      </DoodleBoard>
    </div>
  );
};
