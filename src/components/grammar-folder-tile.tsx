import {
  BookOpen,
  Clock,
  Folder,
  MessageCircle,
  Package,
  Palette,
  Puzzle,
  Search,
  Shapes,
  Star,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { GrammarGroup } from "@/lib/catalog/grammar-pack";

export const UNIT_FOLDER = "У цьому юніті";
export const MY_FOLDER = "Мої";
export const SEARCH_TILE = "Знайти";

type TileName =
  GrammarGroup | typeof UNIT_FOLDER | typeof MY_FOLDER | typeof SEARCH_TILE;
type TileLook = { icon: LucideIcon; tone: string };

const LOOKS: Record<TileName, TileLook> = {
  [UNIT_FOLDER]: { icon: BookOpen, tone: "bg-brand-600 text-white" },
  [MY_FOLDER]: { icon: Star, tone: "bg-lime-300 text-ink" },
  Часи: { icon: Clock, tone: "bg-brand-100 text-brand-900" },
  Дієслова: { icon: Zap, tone: "bg-pink-100 text-pink-700" },
  Речення: { icon: MessageCircle, tone: "bg-sky-100 text-sky-700" },
  Прикметники: { icon: Palette, tone: "bg-peach-100 text-peach-700" },
  "Іменники й займенники": {
    icon: Package,
    tone: "bg-mint-100 text-mint-700",
  },
  "Будова слова": { icon: Puzzle, tone: "bg-lime-200 text-lime-700" },
  Інше: { icon: Shapes, tone: "bg-cream text-ink-muted" },
  [SEARCH_TILE]: { icon: Search, tone: "bg-surface-muted text-ink" },
};

const isTileName = (name: string): name is TileName => name in LOOKS;

/** The colours and the icon of a folder; a folder without its own look is plain lilac. */
export const tileLook = (name: string): TileLook =>
  isTileName(name)
    ? LOOKS[name]
    : { icon: Folder, tone: "bg-brand-100 text-brand-900" };

type GrammarFolderTileProps = {
  name: string;
  /** How many topics are inside. */
  count?: number;
  isOpen: boolean;
  /** id of the panel with the topics. */
  controls: string;
  onToggle: () => void;
};

/** A small folder of grammar topics, its colour only on the icon; a tap opens its topics below. */
export const GrammarFolderTile = ({
  name,
  count,
  isOpen,
  controls,
  onToggle,
}: GrammarFolderTileProps) => {
  const { icon: Icon, tone } = tileLook(name);
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={controls}
      onClick={onToggle}
      className={cn(
        "flex min-h-11 items-center gap-2 rounded-[14px] border-2 py-1 pr-3 pl-1.5 text-left text-sm font-bold text-ink focus-visible:outline-none focus-visible:shadow-focus",
        isOpen
          ? "border-brand-500 bg-brand-50"
          : "border-line bg-surface-card hover:border-brand-300",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-[10px]",
          tone,
        )}
      >
        <Icon className="size-4" strokeWidth={2.5} />
      </span>
      {name}
      {count !== undefined && (
        <span
          aria-hidden="true"
          className="font-semibold text-ink-muted tabular-nums"
        >
          {count}
        </span>
      )}
    </button>
  );
};
