"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import {
  markChatRead,
  sendChatMessage,
  type ChatAuthor,
  type ChatMessage,
} from "@/lib/teacher-store";

const timeFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

type ChatThreadProps = {
  /** Who is typing on this screen. */
  me: ChatAuthor;
  studentId: string;
  groupId: string;
  messages: ChatMessage[];
  /** How the other side is called above their messages, e.g. "Вчителька". */
  otherName: string;
  emptyText: string;
  className?: string;
};

/** The parents–teacher chat about one child: the same thread on both sides, own messages on the right. */
export const ChatThread = ({
  me,
  studentId,
  groupId,
  messages,
  otherName,
  emptyText,
  className,
}: ChatThreadProps) => {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  const thread = messages
    .filter((message) => message.studentId === studentId)
    .toSorted((a, b) => a.sentAt.localeCompare(b.sentAt));

  // Opening the chat (or a new message arriving while it is open) reads the other side's messages.
  useEffect(() => {
    markChatRead(studentId, me);
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [studentId, me, thread.length]);

  const send = (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    sendChatMessage({ studentId, groupId, from: me, text });
    setDraft("");
  };

  return (
    <section
      aria-label="Чат"
      className={cn(
        // Flat card (DESIGN.md §2.2): the thread is nested content in both cabinets.
        "flex flex-col rounded-card border-2 border-line bg-surface-card",
        className,
      )}
    >
      {thread.length === 0 ? (
        <p className="flex-1 px-6 py-14 text-center font-semibold text-ink-muted">
          {emptyText}
        </p>
      ) : (
        <ol
          ref={listRef}
          aria-live="polite"
          className="flex max-h-[28rem] flex-1 flex-col gap-3 overflow-y-auto p-6"
        >
          {thread.map((message) => {
            const mine = message.from === me;
            return (
              <li
                key={message.id}
                className={cn(
                  "flex max-w-[75%] flex-col gap-1",
                  mine ? "items-end self-end" : "items-start self-start",
                )}
              >
                <span className="px-1 text-xs font-bold text-ink-subtle">
                  {mine ? "Ви" : otherName} ·{" "}
                  {timeFormatter.format(new Date(message.sentAt))}
                </span>
                <p
                  className={cn(
                    "rounded-3xl px-4 py-2.5 whitespace-pre-wrap break-words",
                    mine
                      ? "rounded-br-md bg-brand-600 text-white"
                      : "rounded-bl-md bg-brand-50 text-ink",
                  )}
                >
                  {message.text}
                </p>
                {mine && message.readAt && (
                  <span className="px-1 text-xs font-semibold text-ink-subtle">
                    Прочитано
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <form
        onSubmit={send}
        className="flex items-end gap-2 border-t-2 border-line p-4"
      >
        <label htmlFor={`chat-${studentId}`} className="sr-only">
          Повідомлення
        </label>
        <textarea
          id={`chat-${studentId}`}
          rows={2}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) send(event);
          }}
          placeholder="Напишіть повідомлення… (Shift+Enter — новий рядок)"
          className="min-w-0 flex-1 resize-none rounded-block border-2 border-line-control bg-surface-muted px-4 py-3 font-semibold text-ink placeholder:font-normal placeholder:text-ink-subtle focus:border-brand-500 focus:bg-surface-card focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Надіслати"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition-[transform,background-color] duration-100 hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <SendHorizontal aria-hidden="true" className="size-5" strokeWidth={2.25} />
        </button>
      </form>
    </section>
  );
};

/** Messages from `from`'s side the other side hasn't read yet. */
export const unreadFrom = (
  messages: ChatMessage[] | undefined,
  from: ChatAuthor,
  studentId?: string,
) =>
  (messages ?? []).filter(
    (message) =>
      message.from === from &&
      !message.readAt &&
      (!studentId || message.studentId === studentId),
  ).length;
