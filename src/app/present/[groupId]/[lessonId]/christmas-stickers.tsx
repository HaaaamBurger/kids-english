import type { CSSProperties } from "react";
import { Asterisk, MarkerLoop, SwirlLine } from "@/components/hero-doodles";

/**
 * At Christmas the deck keeps the yapigo shapes (ribbons, tags, noodles) but its violet turns festive red: the brand
 * scale is swapped for a red one on the slide screen's root, so every brand-* utility under it follows.
 */
export const CHRISTMAS_THEME = {
  "--color-brand-50": "#fff3ef",
  "--color-brand-100": "#fde2dc",
  "--color-brand-200": "#f8c2b8",
  "--color-brand-300": "#f09487",
  "--color-brand-400": "#e4635a",
  "--color-brand-500": "#d63c38",
  "--color-brand-600": "#c2252b",
  "--color-brand-700": "#a01b22",
  "--color-brand-800": "#7f151b",
  "--color-brand-900": "#631117",
  "--color-brand-950": "#420a0e",
  "--color-ink-brand": "#a01b22",
  // Cards on the slides are soft see-through cream instead of plain white, so the slide's paper shows through.
  "--color-surface-card": "rgb(255 253 246 / 0.78)",
  "--shadow-focus": "0 0 0 2px var(--color-surface-card), 0 0 0 5px #1f7a45",
} as CSSProperties;

/** The painted fir garland round the slide: the paper inside it is see-through, so the slide's own colour shows. */
const CHRISTMAS_FRAME = "/slides/christmas-frame.webp";

/**
 * The garland round the slide: its branches lie half over the paper's edge and half outside it, so the picture is 5.6%
 * wider than the paper on each side and 8.1% taller top and bottom. The whole wreath, corners included, stays in view.
 * Decorative only: hidden from screen readers, never clickable.
 */
const GARLAND_PLACE = "-inset-x-[5.6%] -inset-y-[8.1%] h-[116.2%] w-[111.2%]";

export const ChristmasStickers = () => (
  // eslint-disable-next-line @next/next/no-img-element -- a decorative frame stretched round the whole card
  <img
    src={CHRISTMAS_FRAME}
    alt=""
    aria-hidden="true"
    className={`pointer-events-none absolute z-10 max-w-none select-none ${GARLAND_PLACE}`}
  />
);

/**
 * Behind the slide: deep festive red (the theme's darkest brand shades), a little lighter in the middle, with the
 * brand's fat «noodles» and flowers in lime, coral and gold peeking in from the sides, and snow falling behind it all
 * (it stops for people who turn motion off).
 */
/** Fixed places (no random), so the server and the browser draw the same snow. */
const FLAKES = Array.from({ length: 80 }, (_, index) => ({
  left: (index * 37) % 100,
  size: 5 + ((index * 5) % 10),
  duration: 11 + ((index * 7) % 12),
  delay: -((index * 13) % 23),
  opacity: 0.6 + ((index * 3) % 5) / 12.5,
}));

export const ChristmasBackdrop = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    style={{ backgroundColor: "var(--color-brand-950)", backgroundImage: "radial-gradient(90% 75% at 50% 45%, var(--color-brand-800) 0%, var(--color-brand-950) 75%)" }}
  >
    {FLAKES.map((flake, index) => (
      <span
        key={index}
        className="absolute top-0 rounded-full bg-white motion-safe:animate-[snow-fall_linear_infinite] motion-reduce:hidden"
        style={{
          left: `${flake.left}%`,
          width: flake.size,
          height: flake.size,
          opacity: flake.opacity,
          animationDuration: `${flake.duration}s`,
          animationDelay: `${flake.delay}s`,
        }}
      />
    ))}
    <MarkerLoop className="absolute top-[22vh] -left-16 w-[18vw] -rotate-12 text-lime-500" />
    <MarkerLoop className="absolute -right-12 -bottom-8 w-[24vw] rotate-[160deg] text-brand-300" />
    <SwirlLine className="absolute right-[6vw] -top-2 w-[16vw] text-brand-300" />
    <Asterisk className="absolute bottom-[6vh] left-[3vw] size-16 text-gold-100" />
    <Asterisk className="absolute top-[38vh] right-[1.5vw] size-10 text-lime-500" />
  </div>
);
