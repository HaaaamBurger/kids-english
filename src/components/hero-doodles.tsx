import { giantFontFamily } from "@/app/teacher/_components/dashboard/giant-font";
import { cn } from "@/lib/cn";

type DoodleProps = { className?: string };

const svgBase = "pointer-events-none absolute overflow-visible";

/** Two outline sparkles, a big one and a small one. */
export const Sparkles = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 60 60"
    fill="none"
    className={cn(svgBase, className)}
  >
    <path
      d="M24 6 C25 18 28 21 40 22 C28 23 25 26 24 38 C23 26 20 23 8 22 C20 21 23 18 24 6 Z"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <path
      d="M46 34 C46.6 41 48 42.4 55 43 C48 43.6 46.6 45 46 52 C45.4 45 44 43.6 37 43 C44 42.4 45.4 41 46 34 Z"
      fill="currentColor"
    />
  </svg>
);

/**
 * New Year doodles behind the group's card, kept to the free middle: a garland along the top, a bauble,
 * pen swirls, snowflakes (two huge faint ones as texture), sparkles and a «hello!» sticker.
 * Decorative only: hidden from screen readers, never clickable.
 */
export const HeroDoodles = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
  >
    <Snowflake className="-top-12 -left-12 size-44 rotate-12 text-white/10" />
    <Snowflake className="-right-10 -bottom-14 size-56 -rotate-6 text-white/10" />

    <Garland className="-top-1 left-[30%] w-[32%]" />
    <Bauble
      className="top-0 left-[63%] hidden w-6 xl:block"
      color="var(--color-lime-300)"
      length={34}
    />

    <SwirlLine className="bottom-[7%] left-[55%] hidden w-28 -rotate-6 text-white/45 xl:block" />
    <SwirlLine className="bottom-3 left-[3%] hidden w-40 text-lime-300/70 xl:block" />

    <Snowflake className="top-[30%] left-[60%] size-9 rotate-12 text-pink-100/80" />
    <Snowflake className="bottom-[9%] left-[60%] size-6 text-white/60" />
    <Snowflake className="top-[70%] left-[58%] hidden size-5 text-lime-300 xl:block" />
    <Sparkles className="top-[44%] left-[44%] size-8 text-lime-300" />

    <span
      lang="en"
      style={{ fontFamily: giantFontFamily }}
      className="absolute top-[50%] left-[61%] hidden -rotate-6 rounded-full bg-[#ff7ab8] px-5 pt-1 pb-1.5 text-2xl leading-none text-white 2xl:block"
    >
      hello!
      <span className="absolute -bottom-2 left-5 size-4 rotate-45 rounded-sm bg-[#ff7ab8]" />
    </span>
  </div>
);

/** Hand-drawn snowflake: six arms, each with a little «V» near the tip. */
export const Snowflake = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 60 60"
    fill="none"
    className={cn(svgBase, className)}
  >
    {Array.from({ length: 6 }, (_, index) => (
      <g
        key={index}
        transform={`rotate(${index * 60} 30 30)`}
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      >
        <line x1="30" y1="30" x2="30" y2="5" />
        <polyline points="23,12 30,18 37,12" strokeLinejoin="round" />
      </g>
    ))}
  </svg>
);

const BULB_COLORS = [
  "var(--color-lime-300)",
  "var(--color-pink-100)",
  "#ffb547",
  "var(--color-brand-400)",
  "#ffffff",
];

/** A sagging ink garland with round bulbs in the brand's colours. */
export const Garland = ({ className }: DoodleProps) => {
  const bulbs = [40, 95, 150, 205, 260, 315, 370];
  const sag = (x: number) => 14 + Math.sin((x / 400) * Math.PI) * 46;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 90"
      fill="none"
      className={cn(svgBase, className)}
    >
      <path
        d="M0 14 Q 200 106 400 14"
        stroke="var(--color-ink)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {bulbs.map((x, index) => (
        <g key={x}>
          <line
            x1={x}
            y1={sag(x)}
            x2={x}
            y2={sag(x) + 8}
            stroke="var(--color-ink)"
            strokeWidth="3"
          />
          <ellipse
            cx={x}
            cy={sag(x) + 17}
            rx="7.5"
            ry="10"
            fill={BULB_COLORS[index % BULB_COLORS.length]}
            stroke="var(--color-ink)"
            strokeWidth="2.5"
          />
        </g>
      ))}
    </svg>
  );
};

/** A small gift box with a bow, lime ribbon on lilac. */
export const GiftBox = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 70 70"
    fill="none"
    className={cn(svgBase, className)}
  >
    <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round">
      <rect
        x="10"
        y="30"
        width="50"
        height="34"
        rx="5"
        fill="var(--color-brand-400)"
      />
      <rect
        x="6"
        y="22"
        width="58"
        height="12"
        rx="4"
        fill="var(--color-brand-300)"
      />
      <rect x="30" y="22" width="10" height="42" fill="var(--color-lime-300)" />
      <path
        d="M35 22 C 22 6, 10 14, 22 22 Z M35 22 C 48 6, 60 14, 48 22 Z"
        fill="var(--color-lime-300)"
      />
    </g>
  </svg>
);

/** A Christmas bauble on a thread, with a cap and a shine. `length` is the thread in viewBox units. */
export const Bauble = ({
  className,
  color,
  length = 60,
}: DoodleProps & { color: string; length?: number }) => (
  <svg
    aria-hidden="true"
    viewBox={`0 0 40 ${length + 44}`}
    fill="none"
    className={cn(svgBase, className)}
  >
    <line
      x1="20"
      y1="0"
      x2="20"
      y2={length}
      stroke="var(--color-ink)"
      strokeWidth="2.5"
    />
    <rect
      x="14"
      y={length}
      width="12"
      height="8"
      rx="2"
      fill="#ffb547"
      stroke="var(--color-ink)"
      strokeWidth="2.5"
    />
    <circle
      cx="20"
      cy={length + 24}
      r="16"
      fill={color}
      stroke="var(--color-ink)"
      strokeWidth="3"
    />
    <path
      d={`M11 ${length + 20} C 12 ${length + 15}, 15 ${length + 12}, 19 ${length + 11}`}
      stroke="#fff"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

/** A thin hand-drawn swirl line, like a pen stroke. */
export const SwirlLine = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 60"
    fill="none"
    className={cn(svgBase, className)}
  >
    <path
      d="M4 40 C 30 10, 50 10, 60 30 C 68 46, 50 54, 46 40 C 42 24, 80 8, 110 26 C 140 44, 160 12, 196 22"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * A bold marker ribbon with a loop in the middle, as in the brand references: thick, saturated, its loop fully in
 * view and only the tails running off the card's edge.
 */
export const MarkerLoop = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 220 120"
    fill="none"
    className={cn(svgBase, className)}
  >
    <path
      d="M4 112 C 40 110, 70 96, 92 70 C 112 46, 104 18, 84 22 C 62 26, 70 66, 104 74 C 140 82, 170 40, 216 8"
      stroke="currentColor"
      strokeWidth="18"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** A chunky six-petal asterisk flower with round tips, as in the brand references. */
export const Asterisk = ({ className }: DoodleProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 60 60"
    fill="currentColor"
    className={cn(svgBase, className)}
  >
    {Array.from({ length: 6 }, (_, index) => (
      <ellipse
        key={index}
        cx="30"
        cy="15"
        rx="7.5"
        ry="13"
        transform={`rotate(${index * 60} 30 30)`}
      />
    ))}
    <circle cx="30" cy="30" r="9" />
  </svg>
);

/**
 * A word in fat, bubbly letters: the display font with a thick stroke of its own colour painted under the fill,
 * like the lettering on the brand posters. Decorative: pair it with real text for readers.
 */
export const BubbleWord = ({
  children,
  className,
}: DoodleProps & { children: string }) => (
  <span
    aria-hidden="true"
    lang="en"
    className={cn(
      "pointer-events-none absolute font-display leading-none font-bold whitespace-nowrap select-none [paint-order:stroke_fill] [-webkit-text-stroke:0.14em_currentColor]",
      className,
    )}
  >
    {children}
  </span>
);
