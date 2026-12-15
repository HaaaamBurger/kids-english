import { Great_Vibes, Playfair_Display } from "next/font/google";

/** The curly handwriting of a Christmas card, for the big title on the cover. */
export const cardScript = Great_Vibes({ weight: "400", subsets: ["latin"], display: "swap" });

/** An elegant italic serif, for the line under the title. */
export const cardSerif = Playfair_Display({ style: ["italic"], weight: ["600", "700"], subsets: ["latin"], display: "swap" });
