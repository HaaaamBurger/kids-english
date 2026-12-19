"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Never shrink below this by default, so text stays readable from the back of the class; past it the box scrolls. */
const MIN_SCALE = 0.62;

const verticalPadding = (element: HTMLElement) => {
  const style = getComputedStyle(element);
  return parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
};

/**
 * Shrinks its content evenly (CSS zoom) until it fits the box's height, so a full-screen game shows whole inside a
 * smaller frame. Content that already fits keeps its size.
 */
export const FitToHeight = ({
  className,
  centered = true,
  minScale = MIN_SCALE,
  children,
}: {
  className?: string;
  /** Content that fits fills the box (a child with flex-1 grows) and sits in the middle; off, it starts at the top like a page. */
  centered?: boolean;
  /** The smallest zoom allowed before the box scrolls instead. */
  minScale?: number;
  children: ReactNode;
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const content = contentRef.current;
    if (!box || !content) return;

    const fit = () => {
      const current = content.style.zoom;
      content.style.zoom = "1";
      const natural = content.scrollHeight;
      const room = box.clientHeight - verticalPadding(box);
      const next = Math.round(Math.max(minScale, Math.min(1, room / natural)) * 100) / 100;
      content.style.zoom = String(next);
      if (current !== String(next)) setScale(next);
    };
    // Content stretched to the box keeps its size when what's inside grows (a video loads, a slide changes), so the
    // slide inside is watched too, and a new slide is picked up when it replaces the old one.
    const resizeObserver = new ResizeObserver(fit);
    const watchSlides = () => {
      resizeObserver.disconnect();
      [box, content, ...content.children].forEach((element) => resizeObserver.observe(element));
    };
    const mutationObserver = new MutationObserver(watchSlides);
    mutationObserver.observe(content, { childList: true });
    watchSlides();
    // A slide stretched to the box keeps its own size when a web font arrives and the text grows, so no resize fires.
    document.fonts.addEventListener("loadingdone", fit);
    void document.fonts.ready.then(fit);
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [minScale]);

  return (
    <div ref={boxRef} className={className} data-scale={scale}>
      <div ref={contentRef} className={centered ? "flex min-h-full w-full flex-col justify-center-safe" : "w-full"}>
        {children}
      </div>
    </div>
  );
};
