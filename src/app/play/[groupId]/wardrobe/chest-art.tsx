import { CHEST_LOOK, type ChestTier } from "@/lib/chests";
import { MATERIAL_INFO } from "@/lib/gear-cards";

/*
  A blocky chest, 14×12 pixels, drawn in its tier's material. The lid is its own group,
  so the chest popup can lift it open. 1/2/3 are the material's light, base and shadow,
  L/l the lock, k the outline.
*/

const LID = [
  "..kkkkkkkkkk..",
  ".k1111111111k.",
  "k112222222223k",
  "k122222222233k",
  "kkkkkkLLkkkkkk",
];

const BODY = [
  "k2222kLLk2233k",
  "k2222kllk2333k",
  "k22222kk22333k",
  "k222222222333k",
  "k112222222333k",
  "k333333333333k",
  "kkkkkkkkkkkkkk",
];

const WIDTH = 14;
const HEIGHT = LID.length + BODY.length;
const OUTLINE = "#241b33";

/** The lock is gold, except on a golden chest, where it is iron so it still shows. */
const lockShades = (tier: ChestTier) =>
  MATERIAL_INFO[tier === "gold" ? "iron" : "gold"].shades;

const paletteFor = (tier: ChestTier): Record<string, string> => {
  const [light, base, shadow] = MATERIAL_INFO[CHEST_LOOK[tier]].shades;
  const [lockLight, , lockDark] = lockShades(tier);
  return {
    "1": light,
    "2": base,
    "3": shadow,
    k: OUTLINE,
    L: lockLight,
    l: lockDark,
  };
};

const PixelRows = ({
  rows,
  top,
  palette,
}: {
  rows: string[];
  top: number;
  palette: Record<string, string>;
}) =>
  rows.flatMap((row, y) =>
    row.split("").map((key, x) => {
      const fill = palette[key];
      return fill ? (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={top + y}
          width={1}
          height={1}
          fill={fill}
        />
      ) : null;
    }),
  );

type ChestArtProps = {
  tier: ChestTier;
  lidClassName?: string;
  className?: string;
};

/** Decorative: the chest's name is said in text next to it. */
export const ChestArt = ({ tier, lidClassName, className }: ChestArtProps) => {
  const palette = paletteFor(tier);

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      shapeRendering="crispEdges"
      className={className}
      overflow="visible"
    >
      <g>
        <PixelRows rows={BODY} top={LID.length} palette={palette} />
      </g>
      <g className={lidClassName}>
        <PixelRows rows={LID} top={0} palette={palette} />
      </g>
    </svg>
  );
};

/** The tier's light shade, for the glow and rays around the chest. */
export const chestGlow = (tier: ChestTier) =>
  MATERIAL_INFO[CHEST_LOOK[tier]].shades[0];
