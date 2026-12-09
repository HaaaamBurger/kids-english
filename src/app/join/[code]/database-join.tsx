"use client";

import { ArrowRight, Copy, Link2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { WorldBackdrop } from "@/components/world-backdrop";
import { childAccessToken, reloadChild } from "@/lib/auth-session";
import { STUDENT_AVATAR_PRESETS as STUDENT_AVATARS } from "@/lib/catalog/avatars";
import { cn } from "@/lib/cn";
import type { GroupAvatarChoice } from "@/lib/teacher-store";

const NAME_MAX = 20;

type GroupInfo = {
  groupId: string;
  name: string;
  avatar: GroupAvatarChoice | null;
};
type Joined = { groupId: string; linkToken: string };

/**
 * Joining a group with its invite code when the database is on: a new child types a name,
 * picks a hero, and gets a personal link to keep. Children who were here before use that link.
 */
export const DatabaseJoin = () => {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [group, setGroup] = useState<GroupInfo | null>(null);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState("");
  const [avatarId, setAvatarId] = useState(
    STUDENT_AVATARS[0]?.id ?? "block-kubik",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState<Joined | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/join?code=${encodeURIComponent(code)}`)
      .then(async (response) => {
        if (cancelled) return;
        if (!response.ok) {
          setMissing(true);
          return;
        }
        setGroup((await response.json()) as GroupInfo);
      })
      .catch(() => {
        if (!cancelled) setMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const join = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Напиши, як тебе звати");
      document.getElementById("student-name")?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const token = await childAccessToken();
      const response = await fetch("/api/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code, name: trimmed, avatarId }),
      });
      const data: unknown = await response.json().catch(() => null);
      const result =
        data && typeof data === "object"
          ? (data as Record<string, unknown>)
          : {};
      if (
        !response.ok ||
        typeof result.linkToken !== "string" ||
        typeof result.groupId !== "string"
      ) {
        setError(
          typeof result.error === "string"
            ? result.error
            : "Не вийшло. Спробуй ще раз.",
        );
        return;
      }
      await reloadChild();
      setJoined({ groupId: result.groupId, linkToken: result.linkToken });
    } catch (problem) {
      setError(
        problem instanceof Error && problem.message === "teacher-signed-in"
          ? "У цьому браузері увійшла вчителька. Відкрий посилання в іншому браузері або в режимі інкогніто."
          : "Не вийшло. Спробуй ще раз.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (missing) {
    return (
      <Screen>
        <h1 className="font-display text-3xl font-bold text-ink">
          Код не знайдено 🤔
        </h1>
        <p className="mt-2 text-lg text-ink-muted">
          Перевір посилання від вчительки або попроси надіслати його ще раз.
        </p>
      </Screen>
    );
  }
  if (!group) {
    return (
      <Screen>
        <p className="text-center text-lg text-ink-muted">Завантажую…</p>
      </Screen>
    );
  }

  if (joined) {
    const link = `${window.location.origin}/s/${joined.linkToken}`;
    return (
      <Screen>
        <div className="flex flex-col items-center gap-5 text-center">
          <h1 className="font-display text-3xl font-bold text-ink">
            Ура, ти в групі! 🎉
          </h1>
          <p className="max-w-xl text-lg text-ink">
            Це твоє особисте посилання. Попроси дорослих зберегти його: з ним ти
            зайдеш у свій світ з будь-якого комп’ютера чи планшета.
          </p>
          <p className="flex w-full max-w-xl items-center gap-2 rounded-[18px] border-2 border-brand-200 bg-brand-50 px-4 py-3 text-left">
            <Link2
              aria-hidden="true"
              className="size-5 shrink-0 text-brand-700"
              strokeWidth={2.25}
            />
            <span className="min-w-0 flex-1 truncate font-bold text-ink">
              {link}
            </span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard
                  .writeText(link)
                  .then(() => setCopied(true));
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-card px-3 py-1.5 text-sm font-bold text-ink-brand hover:bg-brand-100 focus-visible:outline-none focus-visible:shadow-focus"
            >
              <Copy aria-hidden="true" className="size-4" strokeWidth={2.25} />
              {copied ? "Скопійовано" : "Скопіювати"}
            </button>
          </p>
          <button
            type="button"
            onClick={() => router.push(`/play/${joined.groupId}`)}
            className="inline-flex items-center justify-center gap-3 rounded-full bg-brand-600 px-10 py-5 font-display text-2xl font-bold text-white transition-transform hover:scale-105 hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-95"
          >
            Увійти у світ
            <ArrowRight
              aria-hidden="true"
              className="size-7"
              strokeWidth={2.5}
            />
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <form onSubmit={join} noValidate className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <GroupAvatar avatar={group.avatar ?? undefined} size="lg" />
          <div>
            <p className="text-lg font-bold text-ink-muted">
              Ласкаво просимо у світ
            </p>
            <h1 className="font-display text-3xl font-bold text-ink">
              {group.name}
            </h1>
          </div>
        </div>
        <p className="rounded-[16px] bg-sky-100 px-4 py-3 text-ink">
          Вже грав(ла) раніше? Відкрий своє <b>особисте посилання</b> від
          вчительки, і потрапиш у свій світ.
        </p>
        <div className="flex flex-col gap-2">
          <label
            htmlFor="student-name"
            className="font-display text-2xl font-bold text-ink"
          >
            Як тебе звати?
          </label>
          <input
            id="student-name"
            value={name}
            maxLength={NAME_MAX}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            placeholder="Тільки ім’я або нікнейм"
            autoComplete="off"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "student-name-error" : undefined}
            className="w-full rounded-[20px] border-4 border-brand-200 bg-surface-card px-5 py-4 font-display text-2xl font-bold text-ink placeholder:text-ink-subtle/70 focus:border-brand-500 focus:shadow-focus focus:outline-none aria-invalid:border-ink-danger"
          />
          {error && (
            <p
              id="student-name-error"
              role="alert"
              className="text-lg font-bold text-ink-danger"
            >
              {error}
            </p>
          )}
        </div>
        <fieldset>
          <legend className="mb-3 font-display text-2xl font-bold text-ink">
            Обери себе
          </legend>
          <div className="grid grid-cols-7 gap-3">
            {STUDENT_AVATARS.map((preset) => (
              <label
                key={preset.id}
                title={preset.label}
                className={cn(
                  "flex cursor-pointer flex-col items-center rounded-[22px] border-4 p-1 transition-transform hover:scale-105 has-focus-visible:shadow-focus",
                  avatarId === preset.id
                    ? "border-brand-600 bg-brand-50"
                    : "border-transparent",
                )}
              >
                <input
                  type="radio"
                  name="student-avatar"
                  checked={avatarId === preset.id}
                  onChange={() => setAvatarId(preset.id)}
                  className="sr-only"
                />
                <span className="sr-only">{preset.label}</span>
                <GroupAvatar
                  avatar={{ kind: "preset", id: preset.id }}
                  size="md"
                />
              </label>
            ))}
          </div>
        </fieldset>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-3 self-center rounded-full bg-brand-600 px-10 py-5 font-display text-2xl font-bold text-white transition-transform hover:scale-105 hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-95 disabled:opacity-60"
        >
          {busy ? "Заходжу…" : "Увійти у світ"}
          <ArrowRight aria-hidden="true" className="size-7" strokeWidth={2.5} />
        </button>
      </form>
    </Screen>
  );
};

const Screen = ({ children }: { children: ReactNode }) => (
  <main className="flex min-h-screen items-center justify-center p-6">
    <WorldBackdrop />
    <div className="w-full max-w-3xl rounded-[36px] bg-surface-card/95 p-8">
      {children}
    </div>
  </main>
);
