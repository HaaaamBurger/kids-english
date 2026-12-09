import type { CSSProperties } from "react";

/*
  A real-looking 3D die built from six CSS faces. Each roll adds two full turns on both axes
  and lands on the rolled face, so it tumbles through the air and settles like a real one.
*/

const SIZE = 88;
const HALF = SIZE / 2;

/** Pip spots on a 3×3 grid (0 = top left, 8 = bottom right). */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Where each face sits on the cube, and how to turn the cube so that face looks at us. */
const FACES: Record<number, { place: string; show: [number, number] }> = {
  1: { place: `rotateY(0deg) translateZ(${HALF}px)`, show: [0, 0] },
  6: { place: `rotateY(180deg) translateZ(${HALF}px)`, show: [0, 180] },
  2: { place: `rotateY(90deg) translateZ(${HALF}px)`, show: [0, -90] },
  5: { place: `rotateY(-90deg) translateZ(${HALF}px)`, show: [0, 90] },
  3: { place: `rotateX(90deg) translateZ(${HALF}px)`, show: [-90, 0] },
  4: { place: `rotateX(-90deg) translateZ(${HALF}px)`, show: [90, 0] },
};

const Face = ({ value }: { value: number }) => (
  <span
    className="absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center rounded-[18px] border-2 border-ink/10 bg-white p-2.5"
    style={{
      transform: FACES[value]?.place,
      backfaceVisibility: "hidden",
      boxShadow: "inset 0 -6px 12px rgb(36 27 51 / 0.12), inset 0 4px 8px rgb(255 255 255 / 0.9)",
    }}
  >
    {Array.from({ length: 9 }, (_, spot) => (
      <span
        key={spot}
        className={
          PIPS[value]?.includes(spot)
            ? value === 1
              ? "size-6 rounded-full bg-[#e0413e] shadow-[inset_0_2px_3px_rgb(0_0_0/0.35)]"
              : "size-4 rounded-full bg-ink shadow-[inset_0_2px_3px_rgb(0_0_0/0.5)]"
            : undefined
        }
      />
    ))}
  </span>
);

type Dice3DProps = { value: number; spins: number };

/** Decorative: the rolled number is always also given in text next to it. */
export const Dice3D = ({ value, spins }: Dice3DProps) => {
  const [x, y] = FACES[value]?.show ?? [0, 0];
  const cube: CSSProperties = {
    width: SIZE,
    height: SIZE,
    transformStyle: "preserve-3d",
    // A slight tilt so three faces show, like a die lying on the table.
    transform: `rotateX(${x + spins * 720 - 18}deg) rotateY(${y + spins * 720 + 24}deg)`,
    transition: "transform 1s cubic-bezier(0.2, 0.75, 0.25, 1)",
  };

  return (
    <span aria-hidden="true" className="relative flex flex-col items-center" style={{ perspective: 600 }}>
      {/* Switching between two identical hop animations restarts the jump without remounting the cube, so it keeps spinning smoothly. */}
      <span
        className={
          spins === 0 ? undefined : spins % 2 === 0 ? "animate-[dice-hop_1s_ease-out_1]" : "animate-[dice-hop-again_1s_ease-out_1]"
        }
      >
        <span className="relative block" style={cube}>
          {[1, 2, 3, 4, 5, 6].map((face) => (
            <Face key={face} value={face} />
          ))}
        </span>
      </span>
      <span className="mt-3 h-3 w-20 rounded-[50%] bg-ink/15 blur-[2px]" />
    </span>
  );
};
