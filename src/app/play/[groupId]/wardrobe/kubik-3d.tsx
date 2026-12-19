"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { PixelSticker } from "@/components/pixel-sticker";
import { cn } from "@/lib/cn";
import {
  findGearItem,
  gearSticker,
  MATERIAL_INFO,
  type GearItem,
  type GearMaterial,
  type GearSlot,
} from "@/lib/gear-cards";
import type { Outfit } from "@/lib/gear-store";
import { kubikBlocks, type Vec3 } from "@/lib/kubik-blocks";
import { KUBIK_CLASSES as styles } from "./kubik-classes";

/** One world unit of the island map, in pixels. */
const U = 84;
const TILT_DEG = -14;
const DRAG_DEG_PER_PX = 0.6;
const GROUND_PX = 64;

const OUTLINE =
  "inset 0 0 0 2px color-mix(in srgb, var(--color-ink) 22%, transparent)";

type FaceSpec = {
  width: number;
  height: number;
  transform: string;
  light: number;
  isFront?: boolean;
};

const facesFor = ([w, h, d]: Vec3): FaceSpec[] => [
  {
    width: w,
    height: h,
    transform: `translateZ(${d / 2}px)`,
    light: 1,
    isFront: true,
  },
  {
    width: w,
    height: h,
    transform: `rotateY(180deg) translateZ(${d / 2}px)`,
    light: 0.72,
  },
  {
    width: d,
    height: h,
    transform: `rotateY(90deg) translateZ(${w / 2}px)`,
    light: 0.86,
  },
  {
    width: d,
    height: h,
    transform: `rotateY(-90deg) translateZ(${w / 2}px)`,
    light: 0.86,
  },
  {
    width: w,
    height: d,
    transform: `rotateX(90deg) translateZ(${h / 2}px)`,
    light: 1.12,
  },
  {
    width: w,
    height: d,
    transform: `rotateX(-90deg) translateZ(${h / 2}px)`,
    light: 0.6,
  },
];

const scaled = ([w, h, d]: Vec3): Vec3 => [w * U, h * U, d * U];

/** World units have y going up from the feet; CSS y goes down. */
const toScreen = ([x, y, z]: Vec3): Vec3 => [x * U, -y * U, z * U];

type BoxProps = { size: Vec3; at: Vec3; background: string; isShiny?: boolean };

/** A cuboid from six faces; sides are darker, the top lighter, so it reads as a block. */
const Box = ({ size, at, background, isShiny = false }: BoxProps) => {
  const [x, y, z] = toScreen(at);

  return (
    <div
      className={styles.box}
      style={{ transform: `translate3d(${x}px, ${y}px, ${z}px)` }}
    >
      {facesFor(scaled(size)).map((face) => (
        <div
          key={face.transform}
          className={cn(styles.face, isShiny && face.isFront && styles.shine)}
          style={{
            left: -face.width / 2,
            top: -face.height / 2,
            width: face.width,
            height: face.height,
            transform: face.transform,
            background,
            boxShadow: OUTLINE,
            filter: face.light === 1 ? undefined : `brightness(${face.light})`,
          }}
        />
      ))}
    </div>
  );
};

/** Hard-edged stripes of the material's three shades: a pixel-texture look without images. */
const metalTexture = (material: GearMaterial) => {
  const [light, base, shadow] = MATERIAL_INFO[material].shades;
  return `linear-gradient(135deg, ${light} 0 24%, ${base} 24% 70%, ${shadow} 70%)`;
};

const WINTER_KUBIK = kubikBlocks({ winter: true });

/** The same winter Kubik who waits on the island. A helmet replaces his Santa hat. */
const KubikBody = ({ hasHelmet }: { hasHelmet: boolean }) =>
  WINTER_KUBIK.filter((block) => !(hasHelmet && block.part === "hat")).map(
    (block) => (
      <Box
        key={`${block.at.join()}-${block.size.join()}`}
        size={block.size}
        at={block.at}
        background={block.color}
      />
    ),
  );

const LEG_X = 0.22;
const ARM_X = 0.66;

type ArmourPiece = { size: Vec3; at: Vec3 };

/** Armour sits just outside his blocks. Tools are held, not worn: they have no armour boxes. */
const ARMOUR: Record<GearSlot, ArmourPiece[]> = {
  helmet: [
    { size: [1.17, 0.42, 1.17], at: [0, 2.44, 0] },
    { size: [0.1, 0.5, 1.17], at: [-0.58, 2.0, 0] },
    { size: [0.1, 0.5, 1.17], at: [0.58, 2.0, 0] },
    { size: [1.17, 0.5, 0.1], at: [0, 2.0, -0.58] },
  ],
  chest: [
    { size: [1.16, 0.98, 0.72], at: [0, 1.12, 0] },
    { size: [0.42, 0.36, 0.48], at: [-ARM_X, 1.36, 0] },
    { size: [0.42, 0.36, 0.48], at: [ARM_X, 1.36, 0] },
  ],
  legs: [
    { size: [0.44, 0.46, 0.44], at: [-LEG_X, 0.42, 0] },
    { size: [0.44, 0.46, 0.44], at: [LEG_X, 0.42, 0] },
  ],
  boots: [
    { size: [0.45, 0.24, 0.5], at: [-LEG_X, 0.12, 0.03] },
    { size: [0.45, 0.24, 0.5], at: [LEG_X, 0.12, 0.03] },
  ],
  pickaxe: [],
  sword: [],
};

const TOOL_SIZE = 1.1;
const TOOL_LAYERS = [-3, -1, 1, 3];

type ToolPose = { hand: Vec3; turnDeg: number; grip: [number, number] };

/** Where the tool sits: the hand, how far it leans, and which point of the picture is the grip (0–1). */
const TOOL_POSE: Record<"pickaxe" | "sword", ToolPose> = {
  pickaxe: { hand: [ARM_X, 0.72, 0.26], turnDeg: 22, grip: [0.5, 0.88] },
  sword: { hand: [-ARM_X, 0.72, 0.26], turnDeg: -62, grip: [0.15, 0.85] },
};

const Tool = ({ item }: { item: GearItem & { slot: "pickaxe" | "sword" } }) => {
  const { hand, turnDeg, grip } = TOOL_POSE[item.slot];
  const [x, y, z] = toScreen(hand);
  const side = TOOL_SIZE * U;

  return (
    <div
      className={styles.part}
      style={{
        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${turnDeg}deg)`,
      }}
    >
      {TOOL_LAYERS.map((layer) => (
        <div
          key={layer}
          className={styles.sprite}
          style={{
            left: -grip[0] * side,
            top: -grip[1] * side,
            width: side,
            height: side,
            transform: `translateZ(${layer}px)`,
            filter:
              layer === TOOL_LAYERS.at(-1) ? undefined : "brightness(0.7)",
          }}
        >
          <PixelSticker sticker={gearSticker(item)} className="size-full" />
        </div>
      ))}
    </div>
  );
};

const isTool = (
  item: GearItem,
): item is GearItem & { slot: "pickaxe" | "sword" } =>
  item.slot === "pickaxe" || item.slot === "sword";

const WornItem = ({ item }: { item: GearItem }) => {
  if (isTool(item)) return <Tool item={item} />;

  return (
    <div className={styles.part}>
      {ARMOUR[item.slot].map((piece) => (
        <Box
          key={piece.at.join()}
          size={piece.size}
          at={piece.at}
          background={metalTexture(item.material)}
          isShiny={MATERIAL_INFO[item.material].isShiny}
        />
      ))}
    </div>
  );
};

export type GearBurst = {
  key: number;
  slot: GearSlot;
  material: GearMaterial | null;
};

const BURST_HEIGHT: Record<GearSlot, number> = {
  helmet: 2.4,
  chest: 1.1,
  legs: 0.45,
  boots: 0.12,
  pickaxe: 0.9,
  sword: 0.9,
};

const SPARK_COUNT = 10;
const PUFF_COUNT = 6;

const ring = (count: number, distance: number) =>
  Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + 0.3;
    return { dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance };
  });

/** "Пуф" of cream clouds and, when something is put on, sparkles in the material's colours. */
const Burst = ({ burst }: { burst: GearBurst }) => {
  const shades = burst.material ? MATERIAL_INFO[burst.material].shades : null;

  return (
    <div
      className={styles.burst}
      style={{ left: "50%", bottom: GROUND_PX + BURST_HEIGHT[burst.slot] * U }}
      aria-hidden="true"
    >
      {ring(PUFF_COUNT, 16).map(({ dx, dy }, index) => (
        <span
          key={`puff${index}`}
          className={styles.puff}
          style={{ "--dx": `${dx}px`, "--dy": `${dy}px` } as CSSProperties}
        />
      ))}
      {shades &&
        ring(SPARK_COUNT, 96).map(({ dx, dy }, index) => (
          <span
            key={`spark${index}`}
            className={styles.spark}
            style={
              {
                "--dx": `${dx}px`,
                "--dy": `${dy}px`,
                background:
                  index % 3 === 2 ? "var(--color-lime-500)" : shades[index % 2],
                animationDelay: `${(index % 3) * 40}ms`,
              } as CSSProperties
            }
          />
        ))}
    </div>
  );
};

type Kubik3DProps = {
  outfit: Outfit;
  angle: number;
  onAngleChange: (angle: number) => void;
  burst: GearBurst | null;
  className?: string;
};

/** Kubik as a block figure the child can turn. Decorative: the outfit is listed in text next to it. */
export const Kubik3D = ({
  outfit,
  angle,
  onAngleChange,
  burst,
  className,
}: Kubik3DProps) => {
  const drag = useRef<{ startX: number; startAngle: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const worn = Object.values(outfit).flatMap(
    (id) => findGearItem(id ?? "") ?? [],
  );

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, startAngle: angle };
    setIsDragging(true);
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    onAngleChange(
      drag.current.startAngle +
        (event.clientX - drag.current.startX) * DRAG_DEG_PER_PX,
    );
  };

  const endDrag = () => {
    drag.current = null;
    setIsDragging(false);
  };

  return (
    <div
      aria-hidden="true"
      className={cn(styles.stage, className)}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div
        key={burst?.key ?? 0}
        className={cn(styles.hop, burst && styles.hopping)}
        style={{ bottom: GROUND_PX }}
      >
        <div
          className={cn(styles.scene, isDragging && styles.dragging)}
          style={{ transform: `rotateX(${TILT_DEG}deg) rotateY(${angle}deg)` }}
        >
          <KubikBody hasHelmet={Boolean(outfit.helmet)} />
          {worn.map((item) => (
            <div
              key={item.id}
              className={cn(
                styles.part,
                burst?.slot === item.slot && styles.dropIn,
              )}
            >
              <WornItem item={item} />
            </div>
          ))}
        </div>
      </div>
      {burst && <Burst key={`burst${burst.key}`} burst={burst} />}
    </div>
  );
};
