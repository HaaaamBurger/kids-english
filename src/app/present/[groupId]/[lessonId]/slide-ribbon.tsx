import { Asterisk } from "@/components/hero-doodles";

const RIBBON_NOTCH = "[clip-path:polygon(0_0,100%_0,82%_50%,100%_100%,0_100%,18%_50%)]";

/**
 * A slide's title on a ribbon banner with notched ends, like the headers on a vocabulary poster: darker tails fold
 * behind both ends, and two little brand flowers sit beside it.
 */
export const SlideRibbon = ({ title, lang }: { title: string; lang?: string }) => (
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
