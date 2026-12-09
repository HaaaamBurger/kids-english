"use client";

import type { ReactNode } from "react";
import { WorldBackdrop } from "@/components/world-backdrop";
import { useAuth } from "@/lib/auth-session";
import { useIsClient } from "@/lib/teacher-store";
import { WorldLoader } from "./world-loader";

/**
 * The child's world with the database on: it opens for a device tied to a child
 * (by their personal link) or for the teacher previewing it. Without the database, as before.
 */
export const PlayGate = ({ children }: { children: ReactNode }) => {
  const auth = useAuth();
  const isClient = useIsClient();

  if (!isClient || auth.status === "loading") return <WorldLoader />;
  if (
    auth.status === "local" ||
    auth.status === "child" ||
    auth.status === "teacher"
  )
    return children;
  if (auth.status === "error") {
    return (
      <Message>
        Не вдалося завантажити світ. Перевір інтернет і онови сторінку.
        <span className="mt-2 block text-sm font-normal text-ink-muted">
          {auth.message}
        </span>
      </Message>
    );
  }
  return (
    <Message>
      Щоб зайти у свій світ, відкрий своє <b>особисте посилання</b> від
      вчительки 🔗
      <span className="mt-2 block text-base font-normal text-ink-muted">
        Немає посилання? Попроси вчительку або батьків надіслати його.
      </span>
    </Message>
  );
};

const Message = ({ children }: { children: ReactNode }) => (
  <main className="flex min-h-screen items-center justify-center p-6">
    <WorldBackdrop />
    <p
      role="status"
      className="w-full max-w-xl rounded-[36px] bg-surface-card/95 p-8 text-center font-display text-2xl font-bold text-ink"
    >
      {children}
    </p>
  </main>
);
