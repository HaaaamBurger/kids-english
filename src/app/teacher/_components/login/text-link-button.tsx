import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** A small text-styled button for secondary actions under a form. */
export const TextLinkButton = ({ className, ...props }: ComponentProps<"button">) => (
  <button
    type="button"
    className={cn(
      "font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-60",
      className,
    )}
    {...props}
  />
);
