import { Squiggle } from "./squiggle";

/** Four-point sparkle star. */
const Star = ({ className }: { className: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={`absolute ${className}`}>
    <path
      d="M12 1 C13 8 16 11 23 12 C16 13 13 16 12 23 C11 16 8 13 1 12 C8 11 11 8 12 1 Z"
      fill="currentColor"
    />
  </svg>
);

const Dot = ({ className }: { className: string }) => <span aria-hidden="true" className={`absolute rounded-full ${className}`} />;

/**
 * Playful pastel stars, ribbons and dots behind the page content.
 * Fixed to the window, never interactive, hidden from assistive tech.
 */
export const BackgroundDecor = () => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden [body:has([data-calm-background])_&]:opacity-30">
    <Squiggle className="top-[8%] -right-16 w-80 text-lime-200/70" />
    <Squiggle variant="loop" className="bottom-[6%] left-[22%] w-72 text-brand-100" />
    <Squiggle className="top-[55%] -right-10 w-56 rotate-12 text-pink-100" />

    <Star className="top-[14%] left-[46%] size-6 text-brand-300/70" />
    <Star className="top-[34%] right-[6%] size-8 text-lime-300" />
    <Star className="bottom-[18%] right-[30%] size-5 text-pink-100" />
    <Star className="top-[70%] left-[28%] size-4 text-sky-100" />
    <Star className="top-[4%] right-[34%] size-4 text-peach-100" />

    <Dot className="top-[24%] right-[18%] size-3 bg-brand-200/70" />
    <Dot className="bottom-[30%] right-[8%] size-4 bg-lime-200" />
    <Dot className="top-[60%] left-[40%] size-2.5 bg-pink-100" />
  </div>
);
