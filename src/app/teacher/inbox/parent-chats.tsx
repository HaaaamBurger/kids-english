"use client";

import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { ChatThread, unreadFrom } from "@/components/chat-thread";
import { GroupAvatar } from "@/components/group-avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { useTeacherState } from "@/lib/teacher-store";

/** «Чат з батьками»: one thread per child whose parents wrote; the list on the left, the thread on the right. */
export const ParentChats = () => {
  const { messages = [], students, groups } = useTeacherState();
  const threads = students
    .map((student) => {
      const mine = messages.filter((item) => item.studentId === student.id);
      const last = mine.reduce<string>(
        (latest, item) => (item.sentAt > latest ? item.sentAt : latest),
        "",
      );
      return { student, last, unread: unreadFrom(mine, "parent") };
    })
    .filter((thread) => thread.last)
    .toSorted((a, b) => b.last.localeCompare(a.last));
  const [openId, setOpenId] = useState<string | null>(null);

  if (threads.length === 0) return null;

  const open =
    threads.find((thread) => thread.student.id === openId) ?? threads[0];
  const unreadTotal = threads.reduce((sum, thread) => sum + thread.unread, 0);

  return (
    <section aria-labelledby="parent-chats-heading" className="mb-8">
      <h2
        id="parent-chats-heading"
        className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-ink"
      >
        <MessageCircle
          aria-hidden="true"
          className="size-5 text-brand-700"
          strokeWidth={2.25}
        />
        Чат з батьками
        {unreadTotal > 0 && <Badge tone="pink">Нових: {unreadTotal}</Badge>}
        <span className="text-sm font-semibold text-ink-subtle">
          · тестовий, лише в цьому браузері
        </span>
      </h2>
      <div className="grid grid-cols-[18rem_minmax(0,1fr)] items-start gap-4">
        <ul className="flex flex-col gap-1 rounded-card border-2 border-line bg-surface-card p-2">
          {threads.map(({ student, unread }) => {
            const active = student.id === open.student.id;
            return (
              <li key={student.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOpenId(student.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-block px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                    active ? "bg-brand-100" : "hover:bg-surface-muted",
                  )}
                >
                  <GroupAvatar avatar={student.avatar} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-ink">
                      Батьки · {student.name}
                    </span>
                    <span className="block truncate text-xs font-semibold text-ink-subtle">
                      {groups.find((group) => group.id === student.groupId)
                        ?.name ?? ""}
                    </span>
                  </span>
                  {unread > 0 && (
                    <span className="flex min-w-5 items-center justify-center rounded-full bg-pink-700 px-1 text-xs font-bold text-white tabular-nums">
                      {unread}
                      <span className="sr-only"> нових</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <ChatThread
          key={open.student.id}
          me="teacher"
          studentId={open.student.id}
          groupId={open.student.groupId}
          messages={messages}
          otherName={`Батьки ${open.student.name}`}
          emptyText="Повідомлень ще немає."
        />
      </div>
    </section>
  );
};
