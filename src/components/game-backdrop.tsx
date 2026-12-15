import { KubikPixel } from "./kubik-pixel";
import { PixelSticker } from "./pixel-sticker";

/*
  Background for the game screens in winter: an icy sky, snow falling, and snowy hills with pixel fir trees.
  Pure CSS, so it loads instantly. The snow stops for people who turn motion off.
*/

const FIR = ["....G.....", "...GgG....", "..GgggG...", "...GgG....", "..GgggG...", ".GgggggG..", "..GgggG...", ".GgggggG..", "GgggggggG.", "....nN...."];

/** Fixed places (no random), so the server and the browser draw the same snow. */
const FLAKES = Array.from({ length: 40 }, (_, index) => ({
  left: (index * 29) % 100,
  size: 4 + ((index * 5) % 7),
  duration: 10 + ((index * 7) % 10),
  delay: -((index * 11) % 20),
}));

export const GameBackdrop = () => (
  <div
    aria-hidden="true"
    className="fixed inset-0 -z-10 overflow-hidden"
    style={{ background: "linear-gradient(180deg, #5b8fd9 0%, #8fb8ec 45%, #cfe3fb 75%, #eef5ff 100%)" }}
  >
    {FLAKES.map((flake, index) => (
      <span
        key={index}
        className="absolute top-0 rounded-full bg-white/85 motion-safe:animate-[snow-fall_linear_infinite] motion-reduce:hidden"
        style={{
          left: `${flake.left}%`,
          width: flake.size,
          height: flake.size,
          animationDuration: `${flake.duration}s`,
          animationDelay: `${flake.delay}s`,
        }}
      />
    ))}

    <div className="absolute inset-x-0 bottom-0">
      <div className="flex items-end justify-between px-[4%]">
        <PixelSticker sticker={{ pixels: FIR }} className="size-36" />
        <PixelSticker sticker={{ pixels: FIR }} className="size-24" />
        <KubikPixel mood="happy" className="size-20" />
        <span className="flex-1" />
        <PixelSticker sticker={{ pixels: FIR }} className="size-28" />
        <PixelSticker sticker={{ pixels: FIR }} className="size-44" />
      </div>
      <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="-mt-6 block h-24 w-full">
        <path d="M0 50 C 240 10, 480 20, 720 46 C 960 72, 1200 20, 1440 36 L1440 120 L0 120 Z" fill="#e8f1fd" />
        <path d="M0 80 C 300 50, 600 70, 900 82 C 1140 92, 1300 70, 1440 76 L1440 120 L0 120 Z" fill="white" />
      </svg>
    </div>
  </div>
);
