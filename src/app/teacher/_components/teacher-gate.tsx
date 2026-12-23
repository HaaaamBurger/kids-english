"use client";

import { Database, LogOut } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { signOut, useAuth } from "@/lib/auth-session";
import { retrySync, useSyncStatus } from "@/lib/db-sync";
import {
  importState,
  localOnlyCount,
  readLocalState,
  useIsClient,
} from "@/lib/teacher-store";
import { plural } from "@/lib/plural";
import { TeacherLogin } from "./login/teacher-login";

/**
 * With the backend connected the cabinet opens only after the teacher signs in.
 * Without it (no keys) everything works from this browser, as before.
 */
export const TeacherGate = ({ children }: { children: ReactNode }) => {
  const auth = useAuth();
  const isClient = useIsClient();

  if (!isClient || auth.status === "loading") {
    return <p className="py-20 text-center text-ink-muted">Завантажую…</p>;
  }
  if (auth.status === "error") {
    return (
      <div
        role="alert"
        className="mx-auto max-w-lg rounded-card bg-pink-100 p-6 text-ink"
      >
        <p className="font-bold">Не вдалося завантажити дані з сервера.</p>
        <p className="mt-1 text-sm">{auth.message}</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>
          Спробувати ще раз
        </Button>
      </div>
    );
  }
  if (auth.status !== "teacher") return <TeacherLogin />;
  return (
    <>
      <ImportBanner />
      {children}
    </>
  );
};

/** After the first sign-in: this browser still holds what was made before the database. */
const ImportBanner = () => {
  const [done, setDone] = useState(false);
  const local = readLocalState();
  const missing = localOnlyCount(local);
  if (done || missing.groups + missing.lessons + missing.other === 0)
    return null;
  return (
    <section
      aria-labelledby="import-heading"
      className="mb-6 flex items-center gap-4 rounded-card border-2 border-brand-300 bg-brand-50 p-5"
    >
      <Database
        aria-hidden="true"
        className="size-8 shrink-0 text-brand-700"
        strokeWidth={2}
      />
      <div className="min-w-0 flex-1">
        <h2
          id="import-heading"
          className="font-display text-lg font-bold text-ink"
        >
          У цьому браузері є ваші дані, яких ще немає в базі
        </h2>
        <p className="text-sm text-ink-muted">
          {missing.groups + missing.lessons > 0
            ? `${missing.groups} ${plural(missing.groups, "група", "групи", "груп")}, ${missing.lessons} ${plural(missing.lessons, "урок чи домашнє", "уроки й домашні", "уроків і домашніх")}, а також учні, юніти й результати.`
            : "Результати учнів, юніти й інші дані, яких ще немає в базі."}{" "}
          Перенесіть їх, щоб бачити на будь-якому комп’ютері.
        </p>
      </div>
      <Button
        onClick={() => {
          importState(local);
          setDone(true);
        }}
      >
        Перенести в базу
      </Button>
    </section>
  );
};

/** Bottom of the sidebar: who is signed in, whether changes are saved, and sign out. */
export const AccountCard = () => {
  const auth = useAuth();
  const sync = useSyncStatus();
  const isClient = useIsClient();
  const signedIn = isClient && auth.status === "teacher";

  return (
    <div className="mt-auto flex items-center gap-3 rounded-[20px] border-2 border-line p-3">
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display text-lg font-bold text-white"
      >
        {signedIn ? (auth.email[0] ?? "В").toUpperCase() : "В"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-ink">
          {signedIn ? auth.email : "Вчитель"}
        </p>
        <p
          role="status"
          className={
            sync.kind === "error"
              ? "text-xs leading-snug text-ink-danger"
              : "text-xs leading-snug text-ink-subtle"
          }
        >
          {!signedIn
            ? "Увійдіть, щоб працювати з базою."
            : sync.kind === "saving"
              ? "Зберігаю…"
              : sync.kind === "error"
                ? `Не збереглося: ${sync.message}`
                : "Усе збережено в базі ✓"}
        </p>
      </div>
      {signedIn && sync.kind === "error" && (
        <button
          type="button"
          onClick={retrySync}
          className="shrink-0 rounded-full bg-pink-100 px-3 py-1.5 text-xs font-bold text-ink-danger hover:brightness-95 focus-visible:outline-none focus-visible:shadow-focus"
        >
          Повторити
        </button>
      )}
      {signedIn && (
        <button
          type="button"
          onClick={() => void signOut()}
          aria-label="Вийти"
          title="Вийти"
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <LogOut aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
};
