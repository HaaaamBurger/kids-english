/*
  Chunky "game" look for the student screens: thick borders with a heavier bottom edge,
  so panels and buttons read as blocks you can press. Pressing pushes the button down.
*/

export const GAME_PANEL =
  "rounded-[28px] border-[3px] border-b-8 border-ink/15 bg-surface-card";

const GAME_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[20px] border-[3px] border-b-8 font-display font-bold transition-[transform,filter,border-width] hover:brightness-105 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1 active:border-b-4";

export const GAME_BUTTON_PRIMARY = `${GAME_BUTTON} border-brand-900 bg-brand-600 text-white`;
export const GAME_BUTTON_LIME = `${GAME_BUTTON} border-lime-700/60 bg-lime-300 text-ink`;
export const GAME_BUTTON_WHITE = `${GAME_BUTTON} border-ink/15 bg-surface-card text-ink`;
