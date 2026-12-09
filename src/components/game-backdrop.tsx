import { KubikPixel } from "./kubik-pixel";
import { PixelSticker } from "./pixel-sticker";

/*
  Background for the game screens: a morning sky with a pixel sun, blocky clouds drifting by,
  and a strip of grass-and-dirt blocks with trees along the bottom. Pure CSS, so it loads instantly.
*/

const TREE = ["...GGGG...", "..GgggGG..", ".GggGgggG.", ".GgggggGG.", "..GGgGGG..", "....nN....", "....nN....", "....nN....", "", ""];
const FLOWER = ["", "", "", "", "", "....p.....", "...pyp....", "....p.....", "....G.....", "....G....."];

const CLOUDS = [
  { top: "8%", width: 180, duration: 95, delay: -10 },
  { top: "20%", width: 120, duration: 120, delay: -60 },
  { top: "33%", width: 220, duration: 140, delay: -30 },
  { top: "14%", width: 150, duration: 110, delay: -85 },
];

const Cloud = ({ width }: { width: number }) => (
  <span className="relative block" style={{ width, height: width * 0.4 }}>
    <span className="absolute bottom-0 left-0 h-1/2 w-full rounded-[6px] bg-white/90" />
    <span className="absolute bottom-1/3 left-[15%] h-1/2 w-[45%] rounded-[6px] bg-white/90" />
    <span className="absolute top-0 left-[40%] h-3/5 w-[35%] rounded-[6px] bg-white" />
  </span>
);

export const GameBackdrop = () => (
  <div
    aria-hidden="true"
    className="fixed inset-0 -z-10 overflow-hidden"
    style={{ background: "linear-gradient(180deg, #6fb4ff 0%, #a9d4ff 45%, #dceeff 70%, #ffe1c4 100%)" }}
  >
    <span className="absolute top-[7%] right-[9%] block size-24 rounded-[10px] border-[6px] border-gold-100/70 bg-[#ffd75e] shadow-[0_0_60px_20px_rgb(255_215_94/0.45)]" />

    {CLOUDS.map((cloud, index) => (
      <span
        key={index}
        className="absolute left-0 animate-[cloud-drift_linear_infinite]"
        style={{ top: cloud.top, animationDuration: `${cloud.duration}s`, animationDelay: `${cloud.delay}s` }}
      >
        <Cloud width={cloud.width} />
      </span>
    ))}

    <div className="absolute inset-x-0 bottom-0">
      <div className="flex items-end justify-between px-[4%]">
        <PixelSticker sticker={{ pixels: TREE }} className="size-36" />
        <PixelSticker sticker={{ pixels: FLOWER }} className="size-14" />
        <KubikPixel mood="happy" className="size-20 animate-[map-float_2.4s_ease-in-out_infinite]" />
        <PixelSticker sticker={{ pixels: FLOWER }} className="size-14" />
        <span className="flex-1" />
        <PixelSticker sticker={{ pixels: FLOWER }} className="size-14" />
        <PixelSticker sticker={{ pixels: TREE }} className="size-44" />
        <PixelSticker sticker={{ pixels: TREE }} className="size-32" />
      </div>
      <div
        className="h-6 border-t-4 border-[#6cbf3a]"
        style={{ background: "repeating-linear-gradient(90deg, #8bd450 0 40px, #7cc843 40px 80px)" }}
      />
      <div
        className="h-16"
        style={{
          background:
            "repeating-linear-gradient(90deg, transparent 0 39px, rgb(0 0 0 / 0.08) 39px 40px), repeating-linear-gradient(180deg, #c98a5a 0 32px, #b8794c 32px 64px)",
        }}
      />
    </div>
  </div>
);
