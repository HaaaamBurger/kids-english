import { Bagel_Fat_One } from "next/font/google";

/** The brand's chunky display face, for the giant tone-on-tone «yap» behind the hero, as in the brandbook. */
const giantFace = Bagel_Fat_One({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const giantFontFamily = giantFace.style.fontFamily;
