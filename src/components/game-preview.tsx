import { PersonStanding, Play, Volume2 } from "lucide-react";
import type { ReactNode } from "react";
import type { GameCategory, GameId } from "@/lib/catalog/games";
import { cn } from "@/lib/cn";

/*
  Schematic previews of each game's mechanic. They show the idea, not the final
  game art, and are hidden from assistive tech (the card title and description carry the meaning).
*/

const CATEGORY_BACKGROUNDS: Record<GameCategory, string> = {
  words: "bg-brand-100",
  sentences: "bg-lime-100",
  reading: "bg-pink-100",
  listening: "bg-sky-100",
  video: "bg-peach-100",
  movement: "bg-mint-100",
};

type BlockTone = "plain" | "brand" | "lime" | "ghost";

const BLOCK_TONES: Record<BlockTone, string> = {
  plain: "bg-surface-card text-ink border-ink/15",
  brand: "bg-brand-600 text-white border-brand-800",
  lime: "bg-lime-300 text-ink border-lime-700/30",
  ghost: "border-dashed border-ink/30 bg-transparent text-transparent",
};

const Block = ({
  children,
  tone = "plain",
  className,
}: {
  children?: ReactNode;
  tone?: BlockTone;
  className?: string;
}) => (
  <span
    className={cn(
      "inline-flex h-7 min-w-7 items-center justify-center rounded-md border-2 border-b-4 px-1.5 text-[11px] font-extrabold leading-none",
      BLOCK_TONES[tone],
      className,
    )}
  >
    {children}
  </span>
);

const Row = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div className={cn("flex items-center justify-center gap-1.5", className)}>
    {children}
  </div>
);

const Lines = ({
  count,
  numbered = false,
}: {
  count: number;
  numbered?: boolean;
}) => (
  <div className="flex w-28 flex-col gap-1.5">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="flex items-center gap-1.5">
        {numbered && (
          <span className="flex size-4 items-center justify-center rounded bg-surface-card text-[11px] font-extrabold text-ink">
            {index + 1}
          </span>
        )}
        <span
          className={cn(
            "h-2 rounded-full bg-ink/20",
            index % 2 ? "w-3/4" : "w-full",
          )}
        />
      </div>
    ))}
  </div>
);

const PREVIEWS: Record<GameId, () => ReactNode> = {
  quiz: () => (
    <Row className="gap-3">
      <span className="flex size-12 items-center justify-center rounded-lg bg-surface-card text-3xl leading-none">
        🐱
      </span>
      <div className="flex flex-col gap-1">
        <Block>cat</Block>
        <Block tone="lime">dog</Block>
        <Block>sun</Block>
      </div>
    </Row>
  ),
  "board-race": () => (
    <div className="grid grid-cols-4 gap-1">
      {["🏰", "9", "10", "🪜", "5", "🛝", "7", "8", "4", "3", "2", "🏠"].map(
        (label, index) => (
          <span
            key={index}
            className={cn(
              "flex size-7 items-center justify-center rounded-md text-[11px] font-extrabold text-ink",
              index % 2 ? "bg-lime-200" : "bg-surface-card",
            )}
          >
            {label}
          </span>
        ),
      )}
    </div>
  ),
  flashcards: () => (
    <div className="relative flex h-full w-full items-center justify-center">
      <span className="absolute h-14 w-24 translate-x-2 -translate-y-1.5 rotate-6 rounded-[10px] border-2 border-b-4 border-ink/15 bg-surface-muted" />
      <span className="relative flex h-14 w-24 items-center justify-center rounded-[10px] border-2 border-b-4 border-brand-700/40 bg-surface-card font-display text-sm font-bold text-ink">
        kitchen
      </span>
    </div>
  ),
  "memory-pairs": () => (
    <div className="grid grid-cols-3 gap-1.5">
      <Block tone="brand" />
      <Block className="text-base">🐶</Block>
      <Block tone="brand" />
      <Block>dog</Block>
      <Block tone="brand" />
      <Block tone="brand" />
    </div>
  ),
  alias: () => (
    <div className="flex flex-col items-center gap-1">
      <span className="text-2xl leading-none">💬</span>
      <Block tone="brand" className="w-20">snowman</Block>
    </div>
  ),
  "word-bomb": () => <span className="text-4xl leading-none">💣</span>,
  "drag-match": () => (
    <div className="flex flex-col items-center gap-1.5">
      <Block tone="brand" className="w-16 -rotate-3">star</Block>
      <span className="text-sm leading-none">↓</span>
      <Block className="w-16 border-dashed">зірка</Block>
    </div>
  ),
  "lava-floor": () => (
    <div className="relative flex h-full w-full flex-col items-center justify-end">
      <span className="absolute top-2 right-3 rounded-full bg-surface-card px-2 text-[11px] font-extrabold text-ink">
        10
      </span>
      <span className="mb-0.5 text-xl leading-none">🧒</span>
      <Row className="relative z-10 mb-1 gap-3">
        <Block>sofa</Block>
        <Block tone="lime">bed</Block>
        <Block>lamp</Block>
      </Row>
      <span className="h-5 w-full rounded-b-[14px] bg-lava-400" />
    </div>
  ),
  "build-word": () => (
    <Row>
      <Block>C</Block>
      <Block tone="ghost">A</Block>
      <Block>T</Block>
      <Block tone="lime" className="-translate-y-3 rotate-6">
        A
      </Block>
    </Row>
  ),
  "missing-word": () => (
    <div className="flex flex-col items-center gap-2">
      <Block tone="lime" className="-rotate-3">
        have
      </Block>
      <Row className="text-[11px] font-extrabold text-ink">
        <span>I</span>
        <Block tone="ghost" className="w-12" />
        <span>a cat</span>
      </Row>
    </div>
  ),
  "word-order": () => (
    <div className="flex flex-col items-center gap-1">
      <span className="size-5 rounded-md bg-brand-600" />
      <Row className="gap-0.5">
        <Block>I</Block>
        <Block>like</Block>
        <Block tone="lime">pizza</Block>
      </Row>
    </div>
  ),
  "write-word": () => (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-sm font-extrabold text-ink">кухня</span>
      <span className="rounded-md border-2 border-brand-300 bg-surface-card px-2 py-0.5 text-xs font-bold text-ink">
        kitch|
      </span>
    </div>
  ),
  "write-sentence": () => (
    <div className="flex flex-col items-center gap-1.5">
      <Row className="gap-0.5">
        <Block>an</Block>
        <Block>is</Block>
        <Block>apple</Block>
      </Row>
      <span className="rounded-md border-2 border-brand-300 bg-surface-card px-2 py-0.5 text-[11px] font-bold text-ink">
        There is an…
      </span>
    </div>
  ),
  "grammar-path": () => (
    <Row className="gap-1">
      <Block tone="lime">💡</Block>
      <Block>1</Block>
      <Block>2</Block>
      <Block>3</Block>
      <Block tone="brand">⭐</Block>
    </Row>
  ),
  "type-form": () => (
    <Row className="text-[11px] font-extrabold text-ink">
      <span>Dad</span>
      <span className="rounded-md border-2 border-brand-300 bg-surface-card px-2 py-1">drin|</span>
      <span>tea</span>
    </Row>
  ),
  "fix-sentence": () => (
    <div className="flex flex-col items-center gap-1.5">
      <Row className="gap-0.5">
        <Block>She</Block>
        <Block className="line-through opacity-60">go</Block>
        <Block>home</Block>
      </Row>
      <Block tone="lime">goes ✓</Block>
    </div>
  ),
  "team-chests": () => (
    <div className="grid grid-cols-4 gap-1">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((number) => (
        <Block key={number} tone={number === 3 ? "lime" : "brand"}>
          {number === 3 ? "✨" : number}
        </Block>
      ))}
    </div>
  ),
  "listening-story": () => (
    <Row className="gap-2">
      <span className="flex size-10 items-center justify-center rounded-full bg-surface-card text-sky-700">
        <Volume2 className="size-5" strokeWidth={2.25} />
      </span>
      <span className="flex flex-col items-center gap-1 text-[11px] font-extrabold text-ink">
        <span className="text-2xl leading-none">🪁</span>
        <Row className="gap-1">
          a red <Block tone="ghost" className="w-9" />
        </Row>
      </span>
    </Row>
  ),
  "find-mistake": () => (
    <Row className="gap-0.5">
      <Block>She</Block>
      <Block className="ring-2 ring-pink-700">are</Block>
      <Block>happy</Block>
    </Row>
  ),
  "true-false": () => (
    <Row className="gap-3">
      <span className="flex flex-col items-center text-[11px] font-extrabold text-ink">
        <span className="text-3xl leading-none">🍎</span>
        It&apos;s red
      </span>
      <span className="flex size-11 items-center justify-center rounded-full bg-lime-300 text-xl font-extrabold text-ink">
        ✓
      </span>
      <span className="flex size-11 items-center justify-center rounded-full bg-surface-card text-xl font-extrabold text-ink">
        ✗
      </span>
    </Row>
  ),
  "read-and-answer": () => (
    <Row className="gap-3">
      <Lines count={4} />
      <span className="flex size-9 items-center justify-center rounded-full bg-surface-card text-lg font-extrabold text-pink-700">
        ?
      </span>
    </Row>
  ),
  "story-order": () => <Lines count={3} numbered />,
  "listen-and-choose": () => (
    <Row className="gap-3">
      <span className="flex size-11 items-center justify-center rounded-full bg-surface-card text-sky-700">
        <Volume2 className="size-6" strokeWidth={2.25} />
      </span>
      <div className="flex gap-1">
        <Block className="h-9 text-xl">🍌</Block>
        <Block tone="lime" className="h-9 text-xl">
          🍎
        </Block>
        <Block className="h-9 text-xl">🍇</Block>
      </div>
    </Row>
  ),
  "listen-and-build": () => (
    <Row className="gap-3">
      <span className="flex size-11 items-center justify-center rounded-full bg-surface-card text-sky-700">
        <Volume2 className="size-6" strokeWidth={2.25} />
      </span>
      <Row className="gap-1">
        <Block>D</Block>
        <Block>O</Block>
        <Block tone="ghost">G</Block>
      </Row>
    </Row>
  ),
  "video-quiz": () => (
    <div className="flex w-36 flex-col gap-1.5">
      <span className="flex h-12 items-center justify-center rounded-lg bg-ink/80 text-white">
        <Play className="size-5 fill-current" />
      </span>
      <span className="relative h-1.5 rounded-full bg-ink/20">
        <span className="absolute top-1/2 left-1/4 size-3 -translate-y-1/2 rounded-full bg-brand-600" />
        <span className="absolute top-1/2 left-2/3 size-3 -translate-y-1/2 rounded-full bg-brand-600" />
      </span>
    </div>
  ),
  "stand-sit": () => (
    <Row className="gap-2 text-mint-700">
      <span className="text-xl font-extrabold">↑</span>
      <PersonStanding className="size-10" strokeWidth={2.25} />
      <span className="text-xl font-extrabold">↓</span>
    </Row>
  ),
  crocodile: () => (
    <Row className="gap-2">
      <span className="text-3xl leading-none">🐊</span>
      <Block tone="ghost">???</Block>
    </Row>
  ),
};

type GamePreviewProps = { id: GameId; category: GameCategory; muted?: boolean };

export const GamePreview = ({
  id,
  category,
  muted = false,
}: GamePreviewProps) => {
  const Preview = PREVIEWS[id];
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-28 items-center justify-center overflow-hidden rounded-[16px]",
        CATEGORY_BACKGROUNDS[category],
        muted && "opacity-50 grayscale",
      )}
    >
      <Preview />
    </div>
  );
};
