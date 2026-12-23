"use client";

import { Copy, Link2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-session";
import { personalLinkFor, renewStudentLink } from "@/lib/student-links";
import type { Student } from "@/lib/teacher-store";

/** The child's personal link: copy it for the child or parents, or make a new one if it was lost. */
export const PersonalLinkCard = ({ student }: { student: Student }) => {
  const auth = useAuth();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (auth.status !== "teacher") return null;
  const link = student.linkToken ? personalLinkFor(student.linkToken) : "";

  const renew = async () => {
    setBusy(true);
    setError("");
    try {
      await renewStudentLink(student.id);
      setConfirming(false);
      setCopied(false);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Не вдалося");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
        <Link2
          aria-hidden="true"
          className="size-5 text-brand-700"
          strokeWidth={2.25}
        />
        Особисте посилання
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        З ним {student.name} заходить у свій світ з будь-якого пристрою, без
        паролів. Надішліть його дитині чи батькам.
      </p>
      {link ? (
        <div className="mt-3 flex items-center gap-2 rounded-[14px] border-2 border-line bg-surface-muted px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">
            {link}
          </span>
          <Button
            variant="secondary"
            className="shrink-0 px-4 py-1.5 text-sm"
            onClick={() =>
              void navigator.clipboard
                .writeText(link)
                .then(() => setCopied(true))
            }
          >
            <Copy aria-hidden="true" className="size-4" strokeWidth={2.25} />
            {copied ? "Скопійовано" : "Скопіювати"}
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink">
          Посилання ще немає: створіть його кнопкою нижче.
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {link && !confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            <RefreshCw
              aria-hidden="true"
              className="size-4"
              strokeWidth={2.25}
            />
            Зробити нове посилання
          </button>
        ) : (
          <>
            {link && (
              <p className="text-sm text-ink">
                Старе посилання перестане працювати, а пристрої, де його
                відкривали, вийдуть зі світу дитини.
              </p>
            )}
            <Button
              className="px-4 py-2 text-sm"
              disabled={busy}
              onClick={() => void renew()}
            >
              {busy
                ? "Створюю…"
                : link
                  ? "Так, нове посилання"
                  : "Створити посилання"}
            </Button>
            {link && (
              <Button
                variant="secondary"
                className="px-4 py-2 text-sm"
                onClick={() => setConfirming(false)}
              >
                Скасувати
              </Button>
            )}
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-ink-danger">
          {error}
        </p>
      )}
    </Card>
  );
};
