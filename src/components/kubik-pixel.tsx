import { PixelSticker } from "./pixel-sticker";

export type KubikMood = "idle" | "happy" | "oops";

const HEAD_TOP = [".llllllll.", ".llllllll.", ".lkkllkkl.", ".llllllll."];
const MOUTHS: Record<KubikMood, [string, string]> = {
  idle: [".llllllll.", ".llkkkkll."],
  happy: [".lkllllkl.", ".llkkkkll."],
  oops: [".llkkkkll.", ".lkllllkl."],
};
const BODY = [".VVVVVVVV.", "lVVVVVVVVl", "..kk..kk..", "..kk..kk.."];

/** Shirt colours for board-game pawns: keys from PIXEL_COLORS. */
export const PAWN_COLORS = ["V", "B", "R", "E", "o", "P"] as const;
export type PawnColor = (typeof PAWN_COLORS)[number];

type KubikPixelProps = { mood?: KubikMood; shirt?: PawnColor; className?: string };

/** Kubik, the game's guide, as pixel art. His mouth shows how the last answer went. Decorative. */
export const KubikPixel = ({ mood = "idle", shirt = "V", className }: KubikPixelProps) => (
  <PixelSticker
    sticker={{ pixels: [...HEAD_TOP, ...MOUTHS[mood], ...BODY.map((row) => row.replaceAll("V", shirt))] }}
    className={className}
  />
);
