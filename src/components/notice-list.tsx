import {
  Backpack,
  Camera,
  FileText,
  MessageCircle,
  Presentation,
  Snowflake,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import type { Notice, NoticeIcon } from "@/lib/notifications";

const ICONS: Record<NoticeIcon, { icon: LucideIcon; tone: string }> = {
  homework: { icon: Backpack, tone: "bg-lime-200 text-lime-700" },
  lesson: { icon: Presentation, tone: "bg-brand-100 text-brand-800" },
  worksheet: { icon: FileText, tone: "bg-pink-100 text-pink-700" },
  photo: { icon: Camera, tone: "bg-sky-100 text-sky-700" },
  note: { icon: MessageCircle, tone: "bg-gold-100 text-gold-800" },
  news: { icon: Snowflake, tone: "bg-sky-100 text-sky-700" },
};

const timeFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

type NoticeListProps = {
  notices: Notice[];
  newIds: Set<string>;
  /** Classes for each row, so the children's screens can use their chunky panels. */
  itemClassName?: string;
  /** Shows a cross on each row that deletes it. */
  onDismiss?: (id: string) => void;
  /** Called when a row's link is followed (e.g. to close a popup). */
  onOpen?: () => void;
};

/** What happened, newest first; new items get a red dot. */
export const NoticeList = ({
  notices,
  newIds,
  itemClassName,
  onDismiss,
  onOpen,
}: NoticeListProps) => (
  <ul className="flex flex-col gap-2">
    {notices.map((notice) => {
      const { icon: Icon, tone } = ICONS[notice.icon];
      const isNew = newIds.has(notice.id);
      return (
        <li key={notice.id} className="relative">
          <Link
            href={notice.href}
            onClick={onOpen}
            className={cn(
              "flex items-center gap-3 rounded-[20px] border-2 border-line bg-surface-card p-3 transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus",
              isNew && "border-pink-700/30 bg-pink-100/60",
              onDismiss && "pr-12",
              itemClassName,
            )}
          >
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-full",
                tone,
              )}
            >
              <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
            </span>
            <span className="min-w-0 flex-1 text-ink">
              {notice.who && <b>{notice.who} </b>}
              {notice.text}
              <span className="block text-sm text-ink-muted">
                {timeFormatter.format(new Date(notice.at))}
              </span>
            </span>
            {isNew && (
              <span className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-pink-700">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full bg-pink-700"
                />
                нове
              </span>
            )}
          </Link>
          {onDismiss && (
            <button
              type="button"
              onClick={() => onDismiss(notice.id)}
              aria-label={`Видалити: ${notice.who ? `${notice.who} ` : ""}${notice.text}`}
              title="Видалити"
              className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-pink-100 hover:text-pink-700 focus-visible:outline-none focus-visible:shadow-focus"
            >
              <X aria-hidden="true" className="size-4.5" strokeWidth={2.5} />
            </button>
          )}
        </li>
      );
    })}
  </ul>
);
