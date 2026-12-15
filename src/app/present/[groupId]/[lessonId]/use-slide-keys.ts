import { useEffect } from "react";

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && Boolean(target.closest("input, textarea, select, [contenteditable], dialog"));

/**
 * ← and → turn the slides inside a stage (words, grammar parts). At the first or last slide the key is left to the
 * stage bar, which then turns to the stage before or after.
 */
export const useSlideKeys = (index: number, lastIndex: number, setIndex: (index: number) => void) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const target = index + step;
      if (step === 0 || target < 0 || target > lastIndex) return;
      event.stopImmediatePropagation();
      setIndex(target);
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [index, lastIndex, setIndex]);
};
