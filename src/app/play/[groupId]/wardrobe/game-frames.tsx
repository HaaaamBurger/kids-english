import type { CSSProperties } from "react";
import { MATERIAL_INFO, type GearSlot } from "@/lib/gear-cards";

/*
  Block-game frames for the kids' gear screens: wooden planks for «Мій сундук» (leather browns) and grey
  stone for «Персонаж» (iron greys), each with sunken inventory cells.
*/

const [WOOD_LIGHT, WOOD, WOOD_DARK] = MATERIAL_INFO.leather.shades;

export const WOOD_SHADES = { light: WOOD_LIGHT, base: WOOD, dark: WOOD_DARK };

/** Sets the wood colours as CSS variables and draws a seam every plank. */
export const WOOD_STYLE = {
  "--wood-light": WOOD_LIGHT,
  "--wood": WOOD,
  "--wood-dark": WOOD_DARK,
  backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 38px, ${WOOD_DARK} 38px 41px)`,
} as CSSProperties;

export const WOOD_PANEL =
  "mx-auto max-w-5xl rounded-[28px] border-4 border-b-[12px] border-ink/80 bg-(--wood) p-5 text-white";

/** A darker strip on the planks, where white text reads well. */
export const WOOD_STRIP = "rounded-[20px] bg-ink/45";

/** A sunken inventory cell: dark top-left edge, light bottom-right edge. */
export const INVENTORY_CELL =
  "relative flex items-center justify-center rounded-[14px] border-4 border-t-ink/60 border-l-ink/60 border-r-(--wood-light) border-b-(--wood-light) bg-(--wood-dark) transition-transform focus-visible:outline-none focus-visible:shadow-focus";

const [STONE_LIGHT, STONE, STONE_DARK] = MATERIAL_INFO.iron.shades;

/** Sets the stone colours as CSS variables and draws a brick pattern. */
export const STONE_STYLE = {
  "--stone-light": STONE_LIGHT,
  "--stone": STONE,
  "--stone-dark": STONE_DARK,
  backgroundImage: [
    `repeating-linear-gradient(to bottom, transparent 0 46px, ${STONE_DARK} 46px 49px)`,
    `repeating-linear-gradient(to right, transparent 0 94px, ${STONE_DARK} 94px 97px)`,
  ].join(", "),
} as CSSProperties;

export const STONE_PANEL =
  "mx-auto max-w-5xl rounded-[28px] border-4 border-b-[12px] border-ink/70 bg-(--stone) p-5 text-ink";

/** A lighter slab on the stone, where dark text reads well. */
export const STONE_STRIP =
  "rounded-[20px] border-4 border-(--stone-dark) bg-(--stone-light)";

/** A sunken stone cell: dark top-left edge, light bottom-right edge. */
export const STONE_CELL =
  "relative flex items-center justify-center rounded-[14px] border-4 border-t-ink/50 border-l-ink/50 border-r-(--stone-light) border-b-(--stone-light) bg-(--stone-dark) transition-transform focus-visible:outline-none focus-visible:shadow-focus";

export const SLOT_LABELS: Record<GearSlot, string> = {
  helmet: "Шолом",
  chest: "Нагрудник",
  legs: "Штани",
  boots: "Чоботи",
  pickaxe: "Кірка",
  sword: "Меч",
};

/** The item's level (1–6) in the cell's corner. */
export const LevelBadge = ({ level }: { level: number }) => (
  <span className="absolute -right-2 -bottom-2 flex size-7 items-center justify-center rounded-[8px] border-[3px] border-ink/70 bg-lime-300 font-display text-sm font-bold text-ink">
    {level}
  </span>
);
