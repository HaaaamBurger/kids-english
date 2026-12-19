import type { ReactNode } from "react";

/*
  The brandbook's line kit (docs/brand/yapigo-v3.html, «Лінії й декор»): fat «noodles» with round ends and thin
  hand-drawn scribbles. Every piece draws inside an <svg> whose units are the slide's 1600 × 900.
*/

const INK_WIDTH = 4;

type PlacedProps = { x: number; y: number; scale?: number; color: string };

const Scribble = ({ x, y, scale = 1, color, d }: PlacedProps & { d: string }) => (
  <path
    d={d}
    transform={`translate(${x} ${y}) scale(${scale})`}
    fill="none"
    stroke={color}
    strokeWidth={INK_WIDTH / scale}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

export const Noodle = ({ d, color, width = 56 }: { d: string; color: string; width?: number }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);

export const Spiral = (props: PlacedProps) => (
  <Scribble {...props} d="M0 0 a4 4 0 1 1 4 4 a9 9 0 1 1 -9 -9 a15 15 0 1 1 15 15 a22 22 0 1 1 -22 -22" />
);

export const Loops = (props: PlacedProps) => (
  <Scribble
    {...props}
    d="M0 0 c14 -30 40 -30 34 -4 c-6 26 -30 16 -18 -6 c12 -22 44 -24 52 0 c6 18 -18 22 -14 2 c4 -20 38 -22 50 -4"
  />
);

export const CurvedArrow = (props: PlacedProps) => (
  <Scribble {...props} d="M0 0 C20 -50 80 -60 110 -20 M110 -20 l-18 -4 M110 -20 l2 -18" />
);

export const Curls = (props: PlacedProps) => (
  <Scribble {...props} d="M0 0 c4 -12 16 -12 13 0 c4 -12 16 -12 13 0 c4 -12 16 -12 13 0" />
);

export const Sparkle = ({ x, y, scale = 1, color }: PlacedProps) => (
  <path
    d="M0 -16 Q0 0 16 0 Q0 0 0 16 Q0 0 -16 0 Q0 0 0 -16Z"
    transform={`translate(${x} ${y}) scale(${scale})`}
    fill={color}
  />
);

const RAYS = 18;

/** A little sun made of rays. */
export const Sun = ({ x, y, scale = 1, color }: PlacedProps) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`} stroke={color} strokeWidth="9" strokeLinecap="round">
    {Array.from({ length: RAYS }, (_, index) => (
      <line key={index} x1="32" x2="84" transform={`rotate(${(360 / RAYS) * index})`} />
    ))}
  </g>
);

/** The whole slide as a drawing board, behind the content. Decorative only. */
export const DoodleBoard = ({ children }: { children: ReactNode }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMid slice"
    className="pointer-events-none absolute inset-0 -z-10 size-full"
  >
    {children}
  </svg>
);
