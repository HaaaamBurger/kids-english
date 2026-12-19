import type { Rarity } from "@/lib/gear-cards";

/** A card's frame by rarity: plain, lilac, glowing violet, shining gold. */
export const RARITY_CARD: Record<Rarity, string> = {
  common: "border-ink/10 bg-surface-card",
  rare: "border-brand-300 bg-brand-50",
  epic: "border-brand-600 bg-brand-100 shadow-[0_0_24px_var(--color-brand-400)]",
  legendary: "chest-card-legendary border-gold-600 bg-gold-100 shadow-[0_0_28px_var(--color-gold-600)]",
};

export const RARITY_CHIP: Record<Rarity, string> = {
  common: "bg-surface-muted text-ink-muted",
  rare: "bg-brand-100 text-ink-brand",
  epic: "bg-brand-600 text-white",
  legendary: "bg-gold-600 text-white",
};
