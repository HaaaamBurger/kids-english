import { Caveat } from "next/font/google";

/** A loose marker handwriting (with Cyrillic) for one accent word, like the scribbled words on the brand posters. */
const handFace = Caveat({
  weight: "700",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

export const handFontFamily = handFace.style.fontFamily;
