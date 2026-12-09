import { FileText, Layers, Link2, PanelsTopLeft, Palette, Puzzle, SquarePlay, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { detectMaterial, type MaterialService } from "@/lib/materials";
import type { Material } from "@/lib/teacher-store";

const SERVICE_STYLES: Record<MaterialService, { icon: LucideIcon; tone: string }> = {
  miro: { icon: PanelsTopLeft, tone: "bg-peach-100 text-peach-700" },
  youtube: { icon: SquarePlay, tone: "bg-pink-100 text-pink-700" },
  google: { icon: FileText, tone: "bg-sky-100 text-sky-700" },
  canva: { icon: Palette, tone: "bg-brand-100 text-brand-800" },
  wordwall: { icon: Puzzle, tone: "bg-lime-200 text-lime-700" },
  quizlet: { icon: Layers, tone: "bg-mint-100 text-mint-700" },
  link: { icon: Link2, tone: "bg-surface-muted text-ink-muted" },
};

export const MaterialIcon = ({ url, className }: { url: string; className?: string }) => {
  const { service } = detectMaterial(url);
  const { icon: Icon, tone } = SERVICE_STYLES[service];
  return (
    <span aria-hidden="true" className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tone, className)}>
      <Icon className="size-4" strokeWidth={2.25} />
    </span>
  );
};

/** A material as a link pill with the service icon; opens in a new tab. */
export const MaterialLink = ({ material }: { material: Material }) => {
  const { label } = detectMaterial(material.url);
  return (
    <a
      href={material.url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex max-w-full items-center gap-2 rounded-full border-2 border-line bg-surface-card py-1 pr-3 pl-1 text-sm font-bold text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:shadow-focus"
    >
      <MaterialIcon url={material.url} className="size-6 rounded-full" />
      <span className="truncate">{material.title || label}</span>
      <span className="sr-only"> ({label}, відкриється в новій вкладці)</span>
    </a>
  );
};
