/*
  Kubik as blocks, in world units with y up from his feet. The island map (Three.js) and the
  wardrobe (CSS 3D) both build him from this list, so he looks the same everywhere.
*/

export type Vec3 = [number, number, number];

export type KubikBlockPart = "legs" | "body" | "head" | "face" | "hat";

export type KubikBlock = { size: Vec3; color: string; at: Vec3; part: KubikBlockPart };

const INK = "#241b33";
const SKIN = "#c6ec7a";
const SHIRT = "#7c3aed";
const JACKET_RED = "#e23d3d";
const FUR_WHITE = "#fbfbff";

const LEGS: KubikBlock[] = [
  { size: [0.35, 0.7, 0.35], color: INK, at: [-0.22, 0.35, 0], part: "legs" },
  { size: [0.35, 0.7, 0.35], color: INK, at: [0.22, 0.35, 0], part: "legs" },
];

const SHIRT_BODY: KubikBlock[] = [
  { size: [0.95, 0.85, 0.5], color: SHIRT, at: [0, 1.1, 0], part: "body" },
  { size: [0.25, 0.75, 0.3], color: SHIRT, at: [-0.62, 1.1, 0], part: "body" },
  { size: [0.25, 0.75, 0.3], color: SHIRT, at: [0.62, 1.1, 0], part: "body" },
];

/** Winter outfit: a red puffy jacket with white fur trim. */
const WINTER_BODY: KubikBlock[] = [
  { size: [1.05, 0.9, 0.6], color: JACKET_RED, at: [0, 1.12, 0], part: "body" },
  { size: [1.1, 0.16, 0.66], color: FUR_WHITE, at: [0, 0.72, 0], part: "body" },
  { size: [0.14, 0.7, 0.05], color: FUR_WHITE, at: [0, 1.15, 0.31], part: "body" },
  { size: [0.3, 0.8, 0.36], color: JACKET_RED, at: [-0.66, 1.1, 0], part: "body" },
  { size: [0.3, 0.8, 0.36], color: JACKET_RED, at: [0.66, 1.1, 0], part: "body" },
  { size: [0.34, 0.14, 0.4], color: FUR_WHITE, at: [-0.66, 0.7, 0], part: "body" },
  { size: [0.34, 0.14, 0.4], color: FUR_WHITE, at: [0.66, 0.7, 0], part: "body" },
];

/** A red Santa hat with a pompom. */
const SANTA_HAT: KubikBlock[] = [
  { size: [1.2, 0.26, 1.2], color: FUR_WHITE, at: [0, 2.66, 0], part: "hat" },
  { size: [0.95, 0.4, 0.95], color: JACKET_RED, at: [0, 2.98, 0], part: "hat" },
  { size: [0.62, 0.36, 0.62], color: JACKET_RED, at: [0.1, 3.34, -0.05], part: "hat" },
  { size: [0.36, 0.3, 0.36], color: JACKET_RED, at: [0.36, 3.56, -0.1], part: "hat" },
  { size: [0.34, 0.34, 0.34], color: FUR_WHITE, at: [0.6, 3.6, -0.1], part: "hat" },
];

const HEAD: KubikBlock[] = [
  { size: [1.05, 1.05, 1.05], color: SKIN, at: [0, 2.05, 0], part: "head" },
  { size: [0.2, 0.24, 0.05], color: INK, at: [-0.22, 2.12, 0.53], part: "face" },
  { size: [0.2, 0.24, 0.05], color: INK, at: [0.22, 2.12, 0.53], part: "face" },
  { size: [0.42, 0.1, 0.05], color: INK, at: [0, 1.82, 0.53], part: "face" },
];

/** Kubik: lime cube head, violet shirt, dark legs, facing +z. `winter` adds a jacket and a Santa hat. */
export const kubikBlocks = ({ winter = false }: { winter?: boolean } = {}): KubikBlock[] => [
  ...LEGS,
  ...(winter ? [...WINTER_BODY, ...SANTA_HAT] : SHIRT_BODY),
  ...HEAD,
];
