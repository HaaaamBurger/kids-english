import { Bagel_Fat_One } from "next/font/google";

/** The chunky rounded face the yapigo wordmark is set in. */
const logoFace = Bagel_Fat_One({ weight: "400", subsets: ["latin"], display: "swap" });

/** The logo's face, for big decorative brand words (Latin only, no Cyrillic). */
export const logoFontFamily = logoFace.style.fontFamily;

/** Letters of the wordmark: each bounces a little, and they overlap like a lively chat. The "i" is dotless: its dot is a speech bubble. */
const LETTERS = [
  { char: "y", x: 0, y: 106, size: 132, rotate: -9, cx: 36.6 },
  { char: "a", x: 61.4, y: 96, size: 118, rotate: 5, cx: 93.9 },
  { char: "p", x: 116, y: 104, size: 126, rotate: -6, cx: 153 },
  { char: "ı", x: 187.7, y: 90, size: 116, rotate: 3, cx: 201.1 },
  { char: "g", x: 211.9, y: 108, size: 130, rotate: -5, cx: 247.9 },
  { char: "o", x: 272.4, y: 96, size: 124, rotate: 7, cx: 307 },
] as const;

const BUBBLE_PATH =
  "M-19 -14 h38 a14 14 0 0 1 14 14 a14 14 0 0 1 -14 14 h-14 l-14 12 l2 -12 h-12 a14 14 0 0 1 -14 -14 a14 14 0 0 1 14 -14Z";
const BUBBLE_DOTS = [-9, 0, 9];
const LETTER_GAP_STROKE = 9;
const VIEW_BOX = "-40 -22 432 166";
const PLAIN_VIEW_BOX = "-8 -22 360 166";

/** Four-point star made of curved spikes; (x, y) is its centre, `radius` the spike length. */
const buildSparklePath = (x: number, y: number, radius: number) =>
  `M${x} ${y - radius} Q${x} ${y} ${x + radius} ${y} Q${x} ${y} ${x} ${y + radius} Q${x} ${y} ${x - radius} ${y} Q${x} ${y} ${x} ${y - radius}Z`;

const SPARKLES = [
  { x: 352, y: 22, radius: 24, rotate: 18 },
  { x: 380, y: 64, radius: 11, rotate: 0 },
  { x: -18, y: -6, radius: 9, rotate: -10 },
] as const;
const MOTION_DASHES_PATH = "M-6 37 l-22 -8 M-8 55 l-26 0 M-4 73 l-22 8";
const MOTION_DASH_WIDTH = 7;

/**
 * Colour sets: letters, the bubble over the "i", and the background the logo sits on (it cuts the gaps between letters).
 * `sparkle` colours the stars and motion dashes. Bright lime vanishes on white or cream (~1.2:1),
 * so the violet logo for light backgrounds uses a tone-on-tone lavender instead.
 */
export const LOGO_COLORS = {
  violet: { ink: "#9500FF", dot: "#B48CFF", sparkle: "#B48CFF", bg: "#FFF3DF" },
  lime: { ink: "#D6F03C", dot: "#FFF3DF", sparkle: "#FFD3E6", bg: "#9500FF" },
  cream: { ink: "#FFF3DF", dot: "#D6F03C", sparkle: "#FFD3E6", bg: "#9500FF" },
  ink: { ink: "#241B33", dot: "#9500FF", sparkle: "#9500FF", bg: "#FFF3DF" },
} as const;

type LogoTone = keyof typeof LOGO_COLORS;

type YapigoLogoProps = {
  tone?: LogoTone;
  /** Override for the background colour when the logo sits on a surface other than its tone's default. */
  background?: string;
  className?: string;
  /** Sparkles and motion dashes around the word; turn off where space is tight or text sits next to the logo. */
  isDecorated?: boolean;
};

/** The yapigo wordmark: bubbly bouncing letters with a speech-bubble dot, sparkles and motion dashes. */
export const YapigoLogo = ({ tone = "violet", background, className, isDecorated = true }: YapigoLogoProps) => {
  const colors = LOGO_COLORS[tone];
  const bg = background ?? colors.bg;

  return (
    <svg viewBox={isDecorated ? VIEW_BOX : PLAIN_VIEW_BOX} role="img" aria-label="yapigo" className={className}>
      {LETTERS.map((letter) => (
        <text
          key={letter.char}
          x={letter.x}
          y={letter.y}
          fontSize={letter.size}
          fontFamily={logoFace.style.fontFamily}
          fill={colors.ink}
          stroke={bg}
          strokeWidth={LETTER_GAP_STROKE}
          strokeLinejoin="round"
          paintOrder="stroke"
          transform={`rotate(${letter.rotate} ${letter.cx} ${letter.y - 40})`}
        >
          {letter.char}
        </text>
      ))}
      <g transform="translate(207.2 5) rotate(-12)">
        <path d={BUBBLE_PATH} fill={colors.dot} stroke={bg} strokeWidth={6} paintOrder="stroke" />
        {BUBBLE_DOTS.map((cx) => (
          <circle key={cx} cx={cx} cy={0} r={3} fill={bg} />
        ))}
      </g>
      {isDecorated && (
        <>
          {SPARKLES.map((sparkle) => (
            <path
              key={sparkle.x}
              d={buildSparklePath(sparkle.x, sparkle.y, sparkle.radius)}
              fill={colors.sparkle}
              transform={`rotate(${sparkle.rotate} ${sparkle.x} ${sparkle.y})`}
            />
          ))}
          <path
            d={MOTION_DASHES_PATH}
            fill="none"
            stroke={colors.sparkle}
            strokeWidth={MOTION_DASH_WIDTH}
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
};
