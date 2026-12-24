"use client";

import { ArrowUp, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { teacherAuthHeaders } from "@/lib/teacher-auth-headers";
import type { TodaySlot } from "./dashboard-stats";

type ChatLine = { role: "user" | "assistant"; text: string };

export const MISHELKA_OPENING = "Привіт! Які у тебе плани сьогодні? 🐾";

const IDEAS = ["Ідея для розминки", "Гра на 5 хвилин", "Що задати додому?"];

/** «18:00 group «Robloxteam» (lesson ready: Winter)» for each group today, so Мішелька knows the day. */
const todaySummary = (slots: TodaySlot[]) =>
  slots.length === 0
    ? "no classes today"
    : slots
        .map(
          ({ group, lesson }) =>
            `${group.scheduleTime ?? "?"} group «${group.name}» (${lesson ? `lesson ready: ${lesson.topic}` : "no lesson planned yet"})`,
        )
        .join("; ");

const askMishelka = async (
  lines: ChatLine[],
  today: string,
): Promise<{ reply: string } | { error: string }> => {
  try {
    const response = await fetch("/api/mishelka-chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await teacherAuthHeaders()),
      },
      body: JSON.stringify({ messages: lines, today }),
    });
    const body: unknown = await response.json().catch(() => null);
    if (body && typeof body === "object") {
      if (response.ok && "reply" in body) return { reply: String(body.reply) };
      if ("error" in body) return { error: String(body.error) };
    }
    return { error: `Помилка сервера (${response.status}).` };
  } catch {
    return { error: "Немає зв’язку із сервером. Спробуйте ще раз." };
  }
};

type MishelkaChatProps = {
  open: boolean;
  onClose: () => void;
  slots: TodaySlot[];
};

/** The chat with Мішелька in its own window on the right; the talk stays while the page is open. */
export const MishelkaChat = ({ open, onClose, slots }: MishelkaChatProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({
      top: logRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [lines, pending]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    const next: ChatLine[] = [...lines, { role: "user", text: trimmed }];
    setLines(next);
    setDraft("");
    setError("");
    setPending(true);
    const result = await askMishelka(next, todaySummary(slots));
    setPending(false);
    if ("reply" in result) {
      setLines([...next, { role: "assistant", text: result.reply }]);
    } else {
      // Take the unanswered message back into the field, so a retry doesn't repeat it.
      setLines(lines);
      setDraft(trimmed);
      setError(result.error);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Чат з Мішелькою"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-0 ml-auto h-dvh max-h-dvh w-[30rem] max-w-[100vw] bg-transparent p-3 backdrop:bg-ink/40"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[2rem] bg-surface-page shadow-2xl">
        <header className="flex items-center gap-3 border-b-2 border-line bg-surface-card px-5 py-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- static mascot cut-out */}
          <img
            src="/mascot/mishelka.webp"
            alt=""
            className="size-11 rounded-full bg-brand-100 object-cover object-top"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-ink">
              Мішелька
            </h2>
            <p className="text-sm font-semibold text-ink-muted">
              Ваша помічниця з уроками
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити чат"
            className="flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
        </header>

        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          className="flex flex-1 flex-col gap-2 overflow-y-auto p-5"
        >
          <Bubble text={MISHELKA_OPENING} />
          {lines.map((line, index) =>
            line.role === "assistant" ? (
              <Bubble key={index} text={line.text} />
            ) : (
              <p
                key={index}
                className="ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-brand-600 px-4 py-2.5 font-semibold whitespace-pre-line text-white"
              >
                {line.text}
              </p>
            ),
          )}
          {pending && <Bubble text="Думаю…" muted />}
          {lines.length === 0 && (
            <div className="mt-2 flex flex-wrap gap-2 pl-11">
              {IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => void send(idea)}
                  className="rounded-full border-2 border-line bg-surface-card px-3.5 py-1.5 text-sm font-bold text-ink-muted hover:border-brand-300 hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
                >
                  {idea}
                </button>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send(draft);
          }}
          className="border-t-2 border-line bg-surface-card p-3"
        >
          {error && (
            <p
              role="alert"
              className="mb-2 px-2 text-sm font-bold text-ink-danger"
            >
              {error}
            </p>
          )}
          <div className="flex items-center gap-2 rounded-full border-2 border-line-control bg-surface-card p-1.5 pl-4 focus-within:border-brand-500 focus-within:shadow-focus">
            <label htmlFor="mishelka-message" className="sr-only">
              Повідомлення Мішельці
            </label>
            <input
              id="mishelka-message"
              autoFocus
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              autoComplete="off"
              placeholder="Напишіть, що плануєте…"
              className="min-w-0 flex-1 bg-transparent font-semibold text-ink placeholder:text-ink-subtle focus:outline-none"
            />
            <button
              type="submit"
              disabled={pending || !draft.trim()}
              aria-label="Надіслати"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.96] disabled:bg-brand-300"
            >
              <ArrowUp
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.5}
              />
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};

const Bubble = ({ text, muted }: { text: string; muted?: boolean }) => (
  <div className="flex max-w-[90%] items-end gap-2">
    {/* eslint-disable-next-line @next/next/no-img-element -- static mascot cut-out */}
    <img
      src="/mascot/mishelka.webp"
      alt=""
      className="size-9 shrink-0 rounded-full bg-brand-100 object-cover object-top"
    />
    <div
      className={cn(
        "rounded-3xl rounded-bl-md bg-surface-card px-4 py-2.5 shadow-sm",
        muted && "animate-pulse text-ink-muted",
      )}
    >
      <p className="flex items-center gap-1 text-xs font-bold text-brand-700">
        <Sparkles aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
        Мішелька
      </p>
      <p className="font-semibold whitespace-pre-line text-ink">{text}</p>
    </div>
  </div>
);
