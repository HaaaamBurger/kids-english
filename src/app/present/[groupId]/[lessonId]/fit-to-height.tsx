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
  /** Centre content that fits; off, it starts at the top like a page. */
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
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, [minScale]);

  return (
    <div ref={boxRef} className={className} data-scale={scale}>
      <div ref={contentRef} className={centered ? "my-auto w-full" : "w-full"}>
        {children}
      </div>
    </div>
  );
};
