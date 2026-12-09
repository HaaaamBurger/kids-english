"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { NoticeList } from "@/components/notice-list";
import { Badge } from "@/components/ui/badge";
import { teacherNotices, unseenNotices } from "@/lib/notifications";
import { markTeacherNoticesSeen, useTeacherState } from "@/lib/teacher-store";

const SHOWN = 10;

/** What the children did lately. Opening it marks everything seen; new rows stay marked until she leaves. */
export const TeacherNotices = () => {
  const state = useTeacherState();
  const notices = teacherNotices(state);
  const [newIds] = useState(
    () =>
      new Set(
        unseenNotices(notices, state.notificationsSeenAt).map(
          (notice) => notice.id,
        ),
      ),
  );

  useEffect(() => {
    if (newIds.size > 0) markTeacherNoticesSeen();
  }, [newIds]);

  if (notices.length === 0) return null;

  return (
    <section aria-labelledby="notices-heading" className="mb-8">
      <h2
        id="notices-heading"
        className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-ink"
      >
        <Bell
          aria-hidden="true"
          className="size-5 text-pink-700"
          strokeWidth={2.25}
        />
        Сповіщення
        {newIds.size > 0 && <Badge tone="pink">Нових: {newIds.size}</Badge>}
      </h2>
      <NoticeList
        notices={notices.slice(0, Math.max(SHOWN, newIds.size))}
        newIds={newIds}
      />
    </section>
  );
};
