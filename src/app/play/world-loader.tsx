"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { GAME_PANEL } from "./_ui";
import { SantaHat } from "./santa-hat";

/*
  Winter loading screen for the child's world: Kubik in a Santa hat hops while blocks fill up.
  It covers the map until the 3D scene has drawn its first frame, then fades away.
*/

const FADE_MS = 500;
const LOADING_BLOCKS = 5;

/** Fixed, hand-picked flakes so the server and the browser draw the same thing. */
const FLAKES = Array.from({ length: 40 }, (_, index) => ({
  left: (index * 37) % 100,
  delay: -((index * 1.7) % 9),
  duration: 7 + (index % 5) * 1.5,
  size: 6 + (index % 4) * 3,
  top: (index * 53) % 100,
}));

export const WorldLoader = ({ done = false }: { done?: boolean }) => {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const timeout = window.setTimeout(() => setGone(true), FADE_MS);
    return () => window.clearTimeout(timeout);
  }, [done]);

  if (gone) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-linear-to-b from-sky-300 via-sky-100 to-violet-50 p-6 transition-opacity duration-500",
        done && "pointer-events-none opacity-0",
      )}
    >
      <div aria-hidden="true" className="absolute inset-0">
        {FLAKES.map((flake, index) => (
          <span
            key={index}
            className="absolute rounded-full bg-white/90 motion-safe:animate-[snow-fall_linear_infinite]"
            style={{
              left: `${flake.left}%`,
              width: flake.size,
              height: flake.size,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              top: `${flake.top}%`,
            }}
          />
        ))}
      </div>

      <div
        role="status"
        className={cn(
          GAME_PANEL,
          "relative flex flex-col items-center gap-6 px-12 py-10",
        )}
      >
        <Kubik />
        <p className="font-display text-3xl font-bold text-ink">
          Завантажую твій світ…
        </p>
        <span aria-hidden="true" className="flex gap-2">
          {Array.from({ length: LOADING_BLOCKS }, (_, index) => (
            <span
              key={index}
              className="size-7 rounded-[7px] border-[3px] border-b-[5px] border-sky-700/30 bg-sky-100 motion-safe:animate-[loader-block_1.5s_ease-in-out_infinite]"
              style={{ animationDelay: `${index * 0.18}s` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
};

/** Our green Kubik in a Santa hat and red jacket, drawn with plain blocks. */
const Kubik = () => (
  <div
    aria-hidden="true"
    className="flex flex-col items-center motion-safe:animate-[kubik-hop_1s_ease-in-out_infinite]"
  >
    <SantaHat className="-mb-3 ml-6 w-24 rotate-6" />
    <span className="relative size-[72px] rounded-[8px] border-[3px] border-b-[6px] border-lime-700/50 bg-lime-300">
      <span className="absolute top-5 left-3.5 h-3.5 w-3 rounded-[2px] bg-ink" />
      <span className="absolute top-5 right-3.5 h-3.5 w-3 rounded-[2px] bg-ink" />
      <span className="absolute bottom-3 left-1/2 h-1.5 w-6 -translate-x-1/2 rounded-[2px] bg-ink" />
    </span>
    <span className="mt-1 h-9 w-14 rounded-[6px] border-[3px] border-b-[6px] border-[#9f1d1d] bg-[#e23d3d]" />
  </div>
);
