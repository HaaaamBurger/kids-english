/*
  A fir garland like the ones on a mantelpiece: dense pine sprigs, pinecones, gold and champagne baubles and warm
  fairy lights. It runs along the top of the slide and hangs down both sides. Drawn once from fixed numbers
  (no random at render), so the server and the browser draw the same garland.
*/

const NEEDLE_GREENS = ["#082c17", "#0d3a1f", "#124a28", "#185731", "#1f6638", "#14432a"];
/** Fresh light-green tips on top, so the branches look soft and fluffy, not drawn. */
const TIP_GREENS = ["#2f7d45", "#3d8f52", "#4c9c5c", "#5aa866"];
const BAUBLE_TONES = [
  { light: "#f6dc9c", dark: "#b8862f" },
  { light: "#f3e6d0", dark: "#b9a07a" },
  { light: "#f1c9a8", dark: "#a8603f" },
];

/** A small, stable "random" number in [0, 1) for a given seed. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

type Needle = { x1: number; y1: number; x2: number; y2: number; color: string; width: number };
type Point = { x: number; y: number };

/** One pine sprig: needles fanning out from a point, mostly along `angle`. */
const SPRIG_NEEDLES = 18;

const sprig = (center: Point, angle: number, size: number, seed: number): Needle[] =>
  Array.from({ length: SPRIG_NEEDLES }, (_, index) => {
    const isTip = index % 3 === 0;
    const spread = (index / (SPRIG_NEEDLES - 1) - 0.5) * 2.8 + (noise(seed + index) - 0.5) * 0.7;
    const direction = angle + spread;
    const length = size * (isTip ? 0.35 + noise(seed * 3 + index) * 0.35 : 0.55 + noise(seed * 3 + index) * 0.6);
    const start = isTip ? 0.45 : 0;
    const palette = isTip ? TIP_GREENS : NEEDLE_GREENS;
    return {
      x1: center.x + Math.cos(direction) * length * start,
      y1: center.y + Math.sin(direction) * length * start,
      x2: center.x + Math.cos(direction) * length * (1 + start),
      y2: center.y + Math.sin(direction) * length * (1 + start),
      color: palette[Math.floor(noise(seed * 7 + index) * palette.length)] ?? "#124a28",
      width: isTip ? 1.6 : 2.2 + noise(seed * 5 + index) * 0.8,
    };
  });

/** Sprigs along a line of points, a few deep so the garland looks full. */
const branchAlong = (points: Point[], size: number, seedBase: number) =>
  points.flatMap((point, index) =>
    [0, 1, 2, 3].flatMap((layer) =>
      sprig(
        {
          x: point.x + (noise(seedBase + index * 5 + layer) - 0.5) * size * 0.8,
          y: point.y + (layer - 1.5) * size * 0.4,
        },
        noise(seedBase + index * 11 + layer) * Math.PI * 2,
        size,
        seedBase + index * 17 + layer * 3,
      ),
    ),
  );

/* ───────── The top run ───────── */

const TOP_WIDTH = 1200;
const TOP_HEIGHT = 120;
const topY = (x: number) => 44 + Math.sin((x / TOP_WIDTH) * Math.PI * 5) * 5;
const TOP_POINTS = Array.from({ length: 70 }, (_, index) => {
  const x = -10 + index * ((TOP_WIDTH + 20) / 69);
  return { x, y: topY(x) };
});
const TOP_NEEDLES = branchAlong(TOP_POINTS, 30, 1);
const TOP_CONES = [90, 300, 520, 700, 910, 1110].map((x, index) => ({ x, y: topY(x) + 20, tilt: index % 2 ? 14 : -12 }));
const TOP_BAUBLES = [180, 410, 610, 800, 1010].map((x, index) => ({ x, y: topY(x) + 26, tone: index % BAUBLE_TONES.length }));
const TOP_LIGHTS = Array.from({ length: 34 }, (_, index) => {
  const x = 20 + index * 34 + noise(index) * 10;
  return { x, y: topY(x) + (noise(index * 9) - 0.5) * 34 };
});

/* ───────── One side drape (the other is its mirror) ───────── */

const SIDE_WIDTH = 150;
const SIDE_HEIGHT = 640;
const SIDE_POINTS = Array.from({ length: 30 }, (_, index) => {
  const t = index / 29;
  return { x: 70 + Math.sin(t * 9) * 8, y: 10 + t * 620 };
});
const SIDE_NEEDLES = SIDE_POINTS.flatMap((point, index) => branchAlong([point], 30, 500 + index * 31));
const SIDE_CONES = [
  { x: 84, y: 160, tilt: 10 },
  { x: 60, y: 360, tilt: -8 },
  { x: 82, y: 540, tilt: 12 },
];
const SIDE_BAUBLES = [
  { x: 52, y: 90, tone: 0 },
  { x: 86, y: 270, tone: 1 },
  { x: 56, y: 460, tone: 2 },
];
const SIDE_LIGHTS = Array.from({ length: 16 }, (_, index) => ({
  x: 70 + (noise(index * 4) - 0.5) * 50,
  y: 30 + index * 38,
}));

const Needles = ({ needles }: { needles: Needle[] }) => (
  <g strokeLinecap="round">
    {needles.map((needle, index) => (
      <line
        key={index}
        x1={needle.x1}
        y1={needle.y1}
        x2={needle.x2}
        y2={needle.y2}
        stroke={needle.color}
        strokeWidth={needle.width}
      />
    ))}
  </g>
);

const Pinecone = ({ x, y, tilt }: { x: number; y: number; tilt: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <ellipse rx="10" ry="16" fill="#6b3f22" />
    {[-9, -3, 3, 9].map((row) => (
      <path key={row} d={`M-8 ${row} Q0 ${row + 5} 8 ${row}`} stroke="#a26a3c" strokeWidth="2" fill="none" />
    ))}
  </g>
);

const Bauble = ({ x, y, tone, id }: { x: number; y: number; tone: number; id: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="13" fill={`url(#${id}-bauble-${tone})`} />
    <ellipse cx="-4" cy="-5" rx="4" ry="2.5" fill="white" opacity="0.55" />
  </g>
);

const Lights = ({ lights, id }: { lights: Point[]; id: string }) => (
  <g filter={`url(#${id}-glow)`}>
    {lights.map((light, index) => (
      <circle
        key={index}
        cx={light.x}
        cy={light.y}
        r="3.6"
        fill="#fff3c4"
        className="motion-safe:animate-[pulse_2.6s_ease-in-out_infinite]"
        style={{ animationDelay: `${(index % 7) * 0.37}s` }}
      />
    ))}
  </g>
);

const Defs = ({ id }: { id: string }) => (
  <defs>
    {BAUBLE_TONES.map((tone, index) => (
      <radialGradient key={index} id={`${id}-bauble-${index}`} cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor={tone.light} />
        <stop offset="100%" stopColor={tone.dark} />
      </radialGradient>
    ))}
    <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="2.5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

export const FirGarlandTop = ({ className }: { className?: string }) => (
  <svg viewBox={`0 0 ${TOP_WIDTH} ${TOP_HEIGHT}`} className={className} aria-hidden="true">
    <Defs id="top" />
    <g filter="drop-shadow(0 8px 10px rgb(20 4 6 / 0.55))">
      <Needles needles={TOP_NEEDLES} />
      {TOP_CONES.map((cone) => (
        <Pinecone key={cone.x} {...cone} />
      ))}
      {TOP_BAUBLES.map((bauble) => (
        <Bauble key={bauble.x} id="top" {...bauble} />
      ))}
    </g>
    <Lights lights={TOP_LIGHTS} id="top" />
  </svg>
);

export const FirGarlandSide = ({
  className,
  preserveAspectRatio,
}: {
  className?: string;
  preserveAspectRatio?: string;
}) => (
  <svg
    viewBox={`0 0 ${SIDE_WIDTH} ${SIDE_HEIGHT}`}
    className={className}
    preserveAspectRatio={preserveAspectRatio}
    aria-hidden="true"
  >
    <Defs id="side" />
    <g filter="drop-shadow(0 8px 10px rgb(20 4 6 / 0.55))">
      <Needles needles={SIDE_NEEDLES} />
      {SIDE_CONES.map((cone) => (
        <Pinecone key={cone.y} {...cone} />
      ))}
      {SIDE_BAUBLES.map((bauble) => (
        <Bauble key={bauble.y} id="side" {...bauble} />
      ))}
    </g>
    <Lights lights={SIDE_LIGHTS} id="side" />
  </svg>
);
