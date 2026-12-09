import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/** Visual state for a visually hidden native radio/checkbox. Decorative: the input carries the state. */
export const CheckMark = ({ checked, className }: { checked: boolean; className?: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      "flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
      checked ? "border-brand-600 bg-brand-600 text-white" : "border-line-control bg-surface-card text-transparent",
      className,
    )}
  >
    <Check className="size-4" strokeWidth={3} />
  </span>
);
