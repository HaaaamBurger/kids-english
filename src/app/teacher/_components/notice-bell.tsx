"use client";

import { ArrowRight, Bell, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NoticeList } from "@/components/notice-list";
import { cn } from "@/lib/cn";
import {
  allTeacherNotices,
  teacherNotices,
  unseenNotices,
} from "@/lib/notifications";
import {
  dismissNotice,
  dismissNotices,
  markTeacherNoticesSeen,
  useIsClient,
  useTeacherState,
} from "@/lib/teacher-store";

const SHOWN = 20;

/** The teacher's bell in the cabinet header: what the children did lately; each one can be deleted. */
export const TeacherNoticeBell = () => {
  const state = useTeacherState();
  const isClient = useIsClient();
  const [open, setOpen] = useState(false);
  const [openedNew, setOpenedNew] = useState<Set<string>>(new Set());
  const panelRef = useRef<HTMLDivElement>(null);

  const notices = isClient ? teacherNotices(state) : [];
  // The "new" mark depends on the current time: work it out only in the browser, never while prerendering.
  const unseen = isClient ? unseenNotices(notices, state.notificationsSeenAt) : [];

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpenedNew(new Set(unseen.map((notice) => notice.id)));
    if (unseen.length > 0) markTeacherNoticesSeen();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !panelRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const clearAll = () =>
    dismissNotices(allTeacherNotices(state).map((notice) => notice.id));

  return (
    <div ref={panelRef} className="relative shrink-0">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unseen.length > 0
            ? `Сповіщення: ${unseen.length} нових`
            : "Сповіщення"
        }
        className={cn(
          "relative flex size-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:shadow-focus",
          open
            ? "bg-brand-100 text-brand-800"
            : "text-ink-muted hover:bg-surface-muted hover:text-ink",
        )}
      >
        <Bell aria-hidden="true" className="size-5.5" strokeWidth={2.25} />
        {unseen.length > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink-500 px-1 text-[11px] font-extrabold text-white tabular-nums ring-2 ring-surface-card"
          >
            {unseen.length > 9 ? "9+" : unseen.length}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-labelledby="teacher-notices-title"
          className="absolute top-[calc(100%+10px)] right-0 flex max-h-[min(70vh,560px)] w-[26rem] flex-col rounded-2xl bg-surface-card text-ink shadow-[0_20px_50px_-15px_rgb(30_0_60/0.45)] ring-1 ring-line"
        >
          <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
            <h2
              id="teacher-notices-title"
              className="font-display text-lg font-bold"
            >
              Сповіщення
            </h2>
            <Link
              href="/teacher/inbox"
              onClick={() => setOpen(false)}
              className="flex items-center gap-1 rounded-full px-2 py-1 text-sm font-bold text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
            >
              Усі вхідні
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.5} />
            </Link>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
            {notices.length === 0 ? (
              <p className="px-1 py-6 text-center text-sm text-ink-muted">
                Повідомлень немає ✨
              </p>
            ) : (
              <NoticeList
                notices={notices.slice(0, Math.max(SHOWN, openedNew.size))}
                newIds={openedNew}
                itemClassName="text-sm"
                onDismiss={dismissNotice}
                onOpen={() => setOpen(false)}
              />
            )}
          </div>

          {notices.length > 0 && (
            <div className="border-t border-line p-2">
              <button
                type="button"
                onClick={clearAll}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-ink-danger hover:bg-pink-100 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.5} />
                Очистити все
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
