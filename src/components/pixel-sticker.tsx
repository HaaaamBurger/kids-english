import { PIXEL_COLORS } from "@/lib/stickers";

type PixelStickerProps = {
  sticker: { pixels: readonly string[]; palette?: Record<string, string> };
  className?: string;
  dim?: boolean;
};

/** Draws a 10×10 treasure, legendary or gear card with crisp square pixels. Decorative: the name is given in text next to it. */
export const PixelSticker = ({ sticker, className, dim = false }: PixelStickerProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 10 10"
    shapeRendering="crispEdges"
    className={className}
    style={dim ? { filter: "grayscale(1)", opacity: 0.25 } : undefined}
  >
    {sticker.pixels.flatMap((row, y) =>
      row.split("").map((key, x) => {
        const fill = (sticker.palette ?? PIXEL_COLORS)[key];
        return fill ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} /> : null;
      }),
    )}
  </svg>
);
