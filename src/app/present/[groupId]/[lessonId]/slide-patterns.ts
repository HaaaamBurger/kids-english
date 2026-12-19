import type { CSSProperties } from "react";
import type { PresentationTheme, SlideCardTone, SlidePattern } from "@/lib/teacher-store";

/** Backgrounds of the holiday slide card: brand cream paper with a faint red, green and gold print, after holiday posters. */
export const SLIDE_PATTERNS: { id: SlidePattern; title: string; style: CSSProperties }[] = [
  { id: "sparkles", title: "Іскорки", style: { backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='90'%3E%3Cpath transform='translate%2820 22%29 scale%280.9%29' d='M0 -10 C 1 -2 2 -1 10 0 C 2 1 1 2 0 10 C -1 2 -2 1 -10 0 C -2 -1 -1 -2 0 -10 Z' fill='%23c2252b' fill-opacity='0.14'/%3E%3Cpath transform='translate%2866 58%29 scale%280.6%29' d='M0 -10 C 1 -2 2 -1 10 0 C 2 1 1 2 0 10 C -1 2 -2 1 -10 0 C -2 -1 -1 -2 0 -10 Z' fill='%231f7a45' fill-opacity='0.14'/%3E%3Cpath transform='translate%2870 16%29 scale%280.35%29' d='M0 -10 C 1 -2 2 -1 10 0 C 2 1 1 2 0 10 C -1 2 -2 1 -10 0 C -2 -1 -1 -2 0 -10 Z' fill='%23c2252b' fill-opacity='0.16'/%3E%3Cpath transform='translate%2824 72%29 scale%280.4%29' d='M0 -10 C 1 -2 2 -1 10 0 C 2 1 1 2 0 10 C -1 2 -2 1 -10 0 C -2 -1 -1 -2 0 -10 Z' fill='%23d4a017' fill-opacity='0.22'/%3E%3C/svg%3E\")" } },
  { id: "snowflakes", title: "Сніжинки", style: { backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cg transform='translate%2850 50%29' stroke='%23c2252b' stroke-opacity='.09' stroke-width='5' fill='none'%3E%3Cg transform='rotate%280%29'%3E%3Cline x1='0' y1='-40' x2='0' y2='40'/%3E%3Cpolyline points='-10,-30 0,-20 10,-30'/%3E%3Cpolyline points='-10,30 0,20 10,30'/%3E%3C/g%3E%3Cg transform='rotate%2860%29'%3E%3Cline x1='0' y1='-40' x2='0' y2='40'/%3E%3Cpolyline points='-10,-30 0,-20 10,-30'/%3E%3Cpolyline points='-10,30 0,20 10,30'/%3E%3C/g%3E%3Cg transform='rotate%28120%29'%3E%3Cline x1='0' y1='-40' x2='0' y2='40'/%3E%3Cpolyline points='-10,-30 0,-20 10,-30'/%3E%3Cpolyline points='-10,30 0,20 10,30'/%3E%3C/g%3E%3C/g%3E%3Cg transform='translate%28125 120%29 scale%28.5%29' stroke='%231f7a45' stroke-opacity='.1' stroke-width='7' fill='none'%3E%3Cg transform='rotate%280%29'%3E%3Cline x1='0' y1='-40' x2='0' y2='40'/%3E%3Cpolyline points='-10,-30 0,-20 10,-30'/%3E%3Cpolyline points='-10,30 0,20 10,30'/%3E%3C/g%3E%3Cg transform='rotate%2860%29'%3E%3Cline x1='0' y1='-40' x2='0' y2='40'/%3E%3Cpolyline points='-10,-30 0,-20 10,-30'/%3E%3Cpolyline points='-10,30 0,20 10,30'/%3E%3C/g%3E%3Cg transform='rotate%28120%29'%3E%3Cline x1='0' y1='-40' x2='0' y2='40'/%3E%3Cpolyline points='-10,-30 0,-20 10,-30'/%3E%3Cpolyline points='-10,30 0,20 10,30'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" } },
  { id: "trees", title: "Ялинки", style: { backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cpath d='M30 14 L46 40 L38 40 L52 62 L8 62 L22 40 L14 40 Z' fill='%231f7a45' fill-opacity='.1'/%3E%3Cpath d='M90 64 L102 84 L96 84 L106 100 L74 100 L84 84 L78 84 Z' fill='%23c2252b' fill-opacity='.1'/%3E%3C/svg%3E\")" } },
  {
    id: "stripes",
    title: "Смуги",
    style: { backgroundImage: "repeating-linear-gradient(90deg, rgb(194 37 43 / 0.06) 0 48px, transparent 48px 96px)" },
  },
  {
    id: "candy",
    title: "Льодяник",
    style: { backgroundImage: "repeating-linear-gradient(135deg, rgb(194 37 43 / 0.07) 0 10px, transparent 10px 30px)" },
  },
  {
    id: "plaid",
    title: "Шотландка",
    style: {
      backgroundImage:
        "repeating-linear-gradient(0deg, rgb(194 37 43 / 0.06) 0 14px, transparent 14px 44px), repeating-linear-gradient(90deg, rgb(31 122 69 / 0.06) 0 14px, transparent 14px 44px)",
    },
  },
  {
    id: "dots",
    title: "Горошок",
    style: {
      backgroundImage: "radial-gradient(rgb(194 37 43 / 0.08) 1.5px, transparent 1.5px)",
      backgroundSize: "22px 22px",
    },
  },
  { id: "plain", title: "Без візерунка", style: {} },
];

/** The colour of the slide card's paper: warm and soft, never plain white. */
export const SLIDE_CARD_TONES: { id: SlideCardTone; title: string; color: string; border: string }[] = [
  { id: "cream", title: "Кремовий", color: "#fff3df", border: "#f3dfc0" },
  { id: "blush", title: "Рум'яний", color: "#f2bfb2", border: "#e49d8c" },
  { id: "mint", title: "Ялинковий", color: "#c9e0ca", border: "#a5c9a7" },
  { id: "gold", title: "Золотавий", color: "#f1d48f", border: "#dfb75e" },
];

/** A lesson without a theme gets the plain brand look. */
export const isFestiveTheme = (theme: PresentationTheme | undefined) => theme === "christmas";

/** The holiday slide's paper: its colour and print. */
export const slidePaperStyle = (toneId: SlideCardTone | undefined, patternId: SlidePattern | undefined): CSSProperties => {
  const tone = SLIDE_CARD_TONES.find((item) => item.id === toneId) ?? SLIDE_CARD_TONES[0];
  const pattern = SLIDE_PATTERNS.find((item) => item.id === patternId) ?? SLIDE_PATTERNS[0];
  return {
    ...(tone && { backgroundColor: tone.color, borderColor: tone.border }),
    ...pattern?.style,
  };
};
