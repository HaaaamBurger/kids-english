import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-lg font-bold transition-[transform,background-color] duration-100 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700",
  secondary:
    "border-2 border-line-strong bg-surface-card text-ink hover:bg-surface-muted",
};

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

export const Button = ({ variant = "primary", className, type = "button", ...props }: ButtonProps) => (
  <button type={type} className={cn(BASE, VARIANTS[variant], className)} {...props} />
);

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant };

export const ButtonLink = ({ variant = "primary", className, ...props }: ButtonLinkProps) => (
  <Link className={cn(BASE, VARIANTS[variant], className)} {...props} />
);
