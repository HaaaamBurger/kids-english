"use client";

import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";

const VISIBLE_MS = 2600;

/**
 * Small confirmation that pops up at the bottom and fades away.
 * Remount it (change its `key`) to show it again. Announced politely to screen readers.
 */
export const Toast = ({ message }: { message: string }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 transition-[opacity,transform] duration-300 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
      }`}
    >
      <p className="flex items-center gap-2 rounded-full bg-ink px-5 py-3 font-bold text-white">
        <CircleCheck aria-hidden="true" className="size-5 text-lime-300" strokeWidth={2.5} />
        {message}
      </p>
    </div>
  );
};
