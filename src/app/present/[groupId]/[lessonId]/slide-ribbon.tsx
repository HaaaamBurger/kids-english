import { Asterisk } from "@/components/hero-doodles";
import { useIsFestive } from "./slide-theme";

const RIBBON_NOTCH = "[clip-path:polygon(0_0,100%_0,82%_50%,100%_100%,0_100%,18%_50%)]";

type SlideTitleProps = { title: string; lang?: string };

/** The slide's title: a speech bubble from the brandbook, or a ribbon banner on the holiday slides. */
export const SlideRibbon = (props: SlideTitleProps) =>
  useIsFestive() ? <RibbonBanner {...props} /> : <TitleBubble {...props} />;

const TitleBubble = ({ title, lang }: SlideTitleProps) => (
  <div className="relative mx-auto mt-3 mb-3 w-max max-w-full -rotate-2">
    <h2
      lang={lang}
      className="rounded-[26px] border-4 border-ink bg-cream px-10 py-2.5 text-center font-display text-4xl font-bold text-ink"
    >
      {title}
    </h2>
    <svg
      aria-hidden="true"
      viewBox="0 0 40 30"
      className="absolute -bottom-6 left-14 h-7 w-9 overflow-visible"
    >
      <path
        d="M4 0 L10 24 L32 0"
        fill="var(--color-cream)"
        stroke="var(--color-ink)"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M6 -2 L30 -2" stroke="var(--color-cream)" strokeWidth="7" />
    </svg>
  </div>
);

/**
 * A slide's title on a ribbon banner with notched ends, like the headers on a vocabulary poster: darker tails fold
 * behind both ends, and two little brand flowers sit beside it.
 */
const RibbonBanner = ({ title, lang }: SlideTitleProps) => (
  <div className="relative mx-auto w-max max-w-full -rotate-1 px-10">
    <span aria-hidden="true" className={`absolute top-3 left-0 h-full w-20 bg-brand-800 ${RIBBON_NOTCH}`} />
    <span aria-hidden="true" className={`absolute top-3 right-0 h-full w-20 bg-brand-800 ${RIBBON_NOTCH}`} />
    <Asterisk className="-top-3 -left-2 size-7 rotate-12 text-lime-500" />
    <Asterisk className="-right-1 -bottom-1 size-5 text-gold-100" />
    <h2
      lang={lang}
      className="relative rounded-[6px] bg-brand-600 px-12 py-3 text-center font-display text-4xl font-bold text-white shadow-[0_5px_0_var(--color-brand-900)]"
    >
      {title}
    </h2>
  </div>
);
