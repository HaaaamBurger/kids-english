"use client";

import {
  Check,
  Copy,
  Mail,
  MessageCircle,
  Send,
  Share2,
  X,
} from "lucide-react";
import { useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";
import type { Group } from "@/lib/teacher-store";

type InviteDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  group: Group;
  inviteUrl: string;
};

/**
 * Native <dialog> opened with showModal(): the browser traps focus, closes on Escape
 * and puts the rest of the page out of reach for assistive tech.
 */
export const InviteDialog = ({
  dialogRef,
  group,
  inviteUrl,
}: InviteDialogProps) => {
  const [copied, setCopied] = useState(false);
  const shareText = `Привіт! Це посилання на наш світ англійської «${group.name}». Код групи: ${group.inviteCode}`;
  const canUseSystemShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const close = () => dialogRef.current?.close();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const shareWithSystem = async () => {
    try {
      await navigator.share({
        title: group.name,
        text: shareText,
        url: inviteUrl,
      });
    } catch {
      // The teacher closed the share sheet: nothing to do.
    }
  };

  const encodedUrl = encodeURIComponent(inviteUrl);
  const encodedText = encodeURIComponent(shareText);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="invite-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-full max-w-lg rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="relative flex flex-col gap-6 p-7">
        <button
          type="button"
          onClick={close}
          aria-label="Закрити"
          className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
        </button>

        <header className="flex items-center gap-4 pr-10">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-lime-200 text-lime-700">
            <Share2 aria-hidden="true" className="size-7" strokeWidth={2.25} />
          </span>
          <div>
            <h2 id="invite-title" className="font-display text-2xl font-bold">
              Запросити учнів
            </h2>
            <p className="text-sm text-ink-muted">{group.name}</p>
          </div>
        </header>

        <div className="flex flex-col items-center gap-2 rounded-[20px] bg-brand-50 p-5">
          <p className="text-sm font-bold text-ink-muted">Код групи</p>
          <p
            aria-label={`Код групи: ${group.inviteCode.split("").join(" ")}`}
            className="flex gap-1.5"
          >
            {group.inviteCode.split("").map((char, index) => (
              <span
                key={index}
                aria-hidden="true"
                className="flex size-11 items-center justify-center rounded-lg border-2 border-b-4 border-brand-300 bg-surface-card font-display text-xl font-bold text-brand-800"
              >
                {char}
              </span>
            ))}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="invite-url" className="text-sm font-bold">
            Посилання
          </label>
          <div className="flex gap-2">
            <input
              id="invite-url"
              readOnly
              value={inviteUrl}
              onFocus={(event) => event.target.select()}
              className="min-w-0 flex-1 rounded-full border-2 border-line-control bg-surface-muted px-4 py-3 font-mono text-sm text-ink focus:border-brand-500 focus:shadow-focus focus:outline-none"
            />
            <button
              type="button"
              onClick={copyLink}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full px-5 font-bold transition-[transform,background-color] focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
                copied
                  ? "bg-lime-300 text-ink"
                  : "bg-brand-600 text-white hover:bg-brand-700",
              )}
            >
              {copied ? (
                <Check
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={2.5}
                />
              ) : (
                <Copy
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={2.25}
                />
              )}
              {copied ? "Скопійовано" : "Копіювати"}
            </button>
          </div>
          <p role="status" className="sr-only">
            {copied ? "Посилання скопійовано" : ""}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold">Поділитися</p>
          <div className="grid grid-cols-3 gap-2">
            <ShareLink
              href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
              icon={
                <Send
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={2.25}
                />
              }
              tone="bg-sky-100 text-sky-700"
            >
              Telegram
            </ShareLink>
            <ShareLink
              href={`viber://forward?text=${encodedText}%20${encodedUrl}`}
              icon={
                <MessageCircle
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={2.25}
                />
              }
              tone="bg-brand-100 text-brand-800"
            >
              Viber
            </ShareLink>
            <ShareLink
              href={`mailto:?subject=${encodeURIComponent(group.name)}&body=${encodedText}%0A${encodedUrl}`}
              icon={
                <Mail
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={2.25}
                />
              }
              tone="bg-pink-100 text-pink-700"
            >
              Пошта
            </ShareLink>
          </div>
          {canUseSystemShare && (
            <button
              type="button"
              onClick={shareWithSystem}
              className="mt-1 flex items-center justify-center gap-2 rounded-full border-2 border-line-strong py-3 font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
            >
              <Share2
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.25}
              />
              Інші способи
            </button>
          )}
        </div>

        <p className="rounded-[16px] bg-surface-muted p-3 text-xs text-ink-muted">
          Поки немає бази, посилання працює лише на цьому комп’ютері: можна
          відкрити й пограти як учень. Для дітей удома запрацює після
          підключення бази.
        </p>
      </div>
    </dialog>
  );
};

type ShareLinkProps = {
  href: string;
  icon: ReactNode;
  tone: string;
  children: ReactNode;
};

const ShareLink = ({ href, icon, tone, children }: ShareLinkProps) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer"
    className="flex flex-col items-center gap-2 rounded-[20px] border-2 border-line p-3 font-bold text-ink transition-[transform,border-color] hover:border-line-strong focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
  >
    <span
      className={cn(
        "flex size-11 items-center justify-center rounded-full",
        tone,
      )}
    >
      {icon}
    </span>
    <span className="text-sm">
      {children}
      <span className="sr-only"> (відкриється в новій вкладці)</span>
    </span>
  </a>
);
