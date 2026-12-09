import { Video } from "lucide-react";
import { cn } from "@/lib/cn";

/** The group's online lesson link (Zoom / Meet), as a big button for children. */
export const MeetingLink = ({
  url,
  className,
}: {
  url?: string;
  className?: string;
}) => {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[20px] border-[3px] border-b-8 border-sky-700/50 bg-sky-100 px-5 py-2.5 font-display text-lg font-bold text-ink transition-[transform,filter] hover:brightness-105 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1 active:border-b-4",
        className,
      )}
    >
      <Video
        aria-hidden="true"
        className="size-5 text-sky-700"
        strokeWidth={2.5}
      />
      Урок онлайн
      <span className="sr-only"> (відкриється в новій вкладці)</span>
    </a>
  );
};
