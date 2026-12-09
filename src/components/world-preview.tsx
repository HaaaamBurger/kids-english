import type { ReactNode } from "react";
import type { WorldId } from "@/lib/catalog/worlds";
import { cn } from "@/lib/cn";

/*
  Schematic scenes for each world. Decorative only: the card title and description
  carry the meaning, so the whole preview is hidden from assistive tech.
*/

const Cube = ({ className }: { className: string }) => (
  <span className={cn("block size-5 rounded-[5px] border-b-4 border-black/15", className)} />
);

const BlocksScene = () => (
  <div className="relative h-full w-full bg-brand-100">
    <span className="absolute top-3 left-5 h-3 w-10 rounded-full bg-surface-card/80" />
    <span className="absolute top-6 right-8 h-3 w-14 rounded-full bg-surface-card/80" />
    <div className="absolute bottom-7 left-6 flex flex-col items-center">
      <Cube className="bg-lime-300" />
      <div className="flex">
        <Cube className="bg-brand-500" />
        <Cube className="bg-brand-300" />
        <Cube className="bg-brand-500" />
      </div>
    </div>
    <div className="absolute right-7 bottom-10 flex flex-col items-center">
      <span className="mb-0.5 size-4 rounded-[4px] bg-brand-700" />
      <div className="flex">
        <Cube className="bg-lime-300" />
        <Cube className="bg-lime-200" />
      </div>
    </div>
    <span className="absolute inset-x-0 bottom-0 h-6 bg-lava-400" />
    <span className="absolute bottom-4 left-1/2 h-2 w-8 rounded-full bg-lava-200" />
  </div>
);

const FootballScene = () => (
  <div className="relative h-full w-full bg-lime-300">
    <span className="absolute inset-x-0 top-0 h-6 bg-sky-100" />
    <span className="absolute top-6 bottom-0 left-1/2 w-1 -translate-x-1/2 bg-surface-card/80" />
    <span className="absolute top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/4 rounded-full border-4 border-surface-card/80" />
    <span className="absolute top-9 right-3 h-12 w-6 rounded-l-md border-4 border-r-0 border-surface-card" />
    <span className="absolute bottom-4 left-8 text-2xl leading-none">⚽</span>
  </div>
);

const SpaceScene = () => (
  <div className="relative h-full w-full bg-brand-950">
    {["top-3 left-6", "top-8 left-20", "top-4 right-10", "bottom-6 left-12", "bottom-3 right-20"].map((position) => (
      <span key={position} className={cn("absolute size-1 rounded-full bg-surface-card", position)} />
    ))}
    <span className="absolute top-4 right-6 size-12 rounded-full bg-pink-100" />
    <span className="absolute top-9 right-3 h-2 w-18 -rotate-12 rounded-full bg-peach-100/80" />
    <span className="absolute bottom-3 left-5 size-9 rounded-full bg-lime-300" />
    <span className="absolute bottom-10 left-1/2 text-xl leading-none">🚀</span>
  </div>
);

const SCENES: Record<WorldId, () => ReactNode> = {
  blocks: BlocksScene,
  football: FootballScene,
  space: SpaceScene,
};

type WorldPreviewProps = { id: WorldId; muted?: boolean; className?: string };

export const WorldPreview = ({ id, muted = false, className }: WorldPreviewProps) => {
  const Scene = SCENES[id];
  return (
    <div
      aria-hidden="true"
      className={cn("h-28 overflow-hidden rounded-[16px]", muted && "opacity-60 saturate-50", className)}
    >
      <Scene />
    </div>
  );
};
