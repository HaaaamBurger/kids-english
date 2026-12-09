"use client";

import { Bell, X } from "lucide-react";
import { useRef, useState } from "react";
import { NoticeList } from "@/components/notice-list";
import { cn } from "@/lib/cn";
import {
  markChildNoticesSeen,
  studentNotices,
  unseenNotices,
  useChildSeenAt,
} from "@/lib/notifications";
import { useTeacherState } from "@/lib/teacher-store";
import { GAME_BUTTON_WHITE, GAME_PANEL } from "../_ui";

const SHOWN = 10;

/** The child's bell: new lessons, homework and the teacher's notes. Opening it marks them seen. */
export const NoticeBell = ({ studentId }: { studentId: string }) => {
  const state = useTeacherState();
  const seenAt = useChildSeenAt(studentId);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openedNew, setOpenedNew] = useState<Set<string>>(new Set());

  const notices = studentNotices(state, studentId);
  const unseen = unseenNotices(notices, seenAt);

  const open = () => {
    setOpenedNew(new Set(unseen.map((notice) => notice.id)));
    markChildNoticesSeen(studentId);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={
          unseen.length > 0
            ? `Сповіщення: ${unseen.length} нових`
            : "Сповіщення: нових немає"
        }
        className={cn(GAME_BUTTON_WHITE, "relative size-[72px]")}
      >
        <Bell aria-hidden="true" className="size-7" strokeWidth={2.5} />
        {unseen.length > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-2 -right-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-pink-700 px-1.5 font-sans text-sm font-extrabold text-white ring-[3px] ring-surface-card"
          >
            {unseen.length > 9 ? "9+" : unseen.length}
          </span>
        )}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="notices-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className={cn(
          GAME_PANEL,
          "m-auto max-h-[90vh] w-full max-w-xl overflow-y-auto p-0 text-ink backdrop:bg-ink/50",
        )}
      >
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 id="notices-title" className="font-display text-3xl font-bold">
              Сповіщення
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Закрити сповіщення"
              className={cn(GAME_BUTTON_WHITE, "size-12 shrink-0")}
            >
              <X aria-hidden="true" className="size-6" strokeWidth={2.5} />
            </button>
          </div>
          {notices.length === 0 ? (
            <p className="text-lg text-ink-muted">Поки нічого нового ✨</p>
          ) : (
            <NoticeList
              notices={notices.slice(0, Math.max(SHOWN, openedNew.size))}
              newIds={openedNew}
              itemClassName="text-lg"
            />
          )}
        </div>
      </dialog>
    </>
  );
};
