"use client";

import { LoaderCircle, Sparkles, TriangleAlert } from "lucide-react";
import { teacherAuthHeaders } from "@/lib/teacher-auth-headers";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select, TextArea } from "@/components/ui/field";
import { LEVELS, type Level } from "@/lib/catalog/levels";
import {
  DRAFT_PRICE_NOTE,
  draftCostUsd,
  LessonDraftSchema,
  type LessonDraft,
  type LessonDraftRequest,
} from "@/lib/lesson-draft-schema";

type AiDraftPanelProps = {
  /** What the form already knows; the panel adds the teacher's focus and the level. */
  request: Omit<LessonDraftRequest, "focus" | "level">;
  groupLevel: Level;
  onDraft: (draft: LessonDraft) => void;
};

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; cents: number }
  | { kind: "error"; message: string };

const FOCUS_MAX_LENGTH = 400;

/** "Скласти з ШІ": asks the server for a draft and hands it to the form. Nothing is saved here. */
export const AiDraftPanel = ({
  request,
  groupLevel,
  onDraft,
}: AiDraftPanelProps) => {
  const [focus, setFocus] = useState("");
  const [level, setLevel] = useState<Level>(groupLevel);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [isOpen, setIsOpen] = useState(false);
  const isOwn = request.source === "own";
  const topic = request.topic || (isOwn ? focus.trim().slice(0, 160) : "");

  const compose = async () => {
    if (!topic) {
      setStatus({
        kind: "error",
        message: "Спершу напишіть тему або що діти не знають.",
      });
      return;
    }
    setStatus({ kind: "loading" });
    try {
      const response = await fetch("/api/lesson-draft", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(await teacherAuthHeaders()),
        },
        body: JSON.stringify({
          ...request,
          topic,
          focus: focus.trim(),
          level,
        } satisfies LessonDraftRequest),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          body && typeof body === "object" && "error" in body
            ? String(body.error)
            : `Помилка сервера (${response.status}).`;
        setStatus({ kind: "error", message });
        return;
      }
      const draft =
        body && typeof body === "object" && "draft" in body
          ? LessonDraftSchema.safeParse(body.draft)
          : null;
      if (!draft?.success) {
        setStatus({
          kind: "error",
          message: "ШІ повернув незрозумілу відповідь. Спробуйте ще раз.",
        });
        return;
      }
      const usage =
        body && typeof body === "object" && "usage" in body
          ? (body.usage as { input: number; output: number })
          : { input: 0, output: 0 };
      onDraft(draft.data);
      setStatus({ kind: "done", cents: draftCostUsd(usage) * 100 });
    } catch {
      setStatus({
        kind: "error",
        message:
          "Немає зв’язку із сервером. Перевірте інтернет і спробуйте ще раз.",
      });
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={false}
        className="mt-5 flex w-full items-center gap-3 rounded-[20px] border-2 border-dashed border-brand-200 bg-brand-50 px-5 py-3 text-left hover:border-brand-500 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <Sparkles
          aria-hidden="true"
          className="size-5 shrink-0 text-brand-600"
        />
        <span className="flex min-w-0 flex-col">
          <span className="font-display font-bold text-ink">Скласти з ШІ</span>
          <span className="text-sm text-ink-muted">
            Необов’язково: ШІ допише речення, питання й вихідне завдання до
            обраних слів.
          </span>
        </span>
      </button>
    );
  }

  return (
    <section
      aria-labelledby="ai-draft-title"
      className="mt-5 rounded-[20px] border-2 border-brand-200 bg-brand-50 p-5"
    >
      <h3
        id="ai-draft-title"
        className="flex items-center gap-2 font-display text-lg font-bold text-ink"
      >
        <Sparkles aria-hidden="true" className="size-5 text-brand-600" />
        Скласти з ШІ
      </h3>
      <p className="mt-1 text-sm text-ink-muted">
        {isOwn
          ? "ШІ запропонує слова, граматику, речення для вправ, питання для говоріння й вихідне завдання."
          : "ШІ візьме слова й граматику обраного юніту та розділу й допише речення для вправ, питання й вихідне завдання."}{" "}
        Чернетка лише заповнить форму нижче: перевірте й виправте все перед
        збереженням.
      </p>
      <div className="mt-4 grid grid-cols-[1fr_12rem] items-start gap-4">
        <Field
          label={
            isOwn
              ? "Що діти не знають або плутають"
              : "На чому зосередитись (необов’язково)"
          }
          htmlFor="ai-focus"
          hint={`Наприклад: Present Simple vs Present Continuous, діти плутають. ${focus.length} / ${FOCUS_MAX_LENGTH}`}
        >
          <TextArea
            id="ai-focus"
            value={focus}
            maxLength={FOCUS_MAX_LENGTH}
            onChange={(event) => setFocus(event.target.value)}
            className="min-h-20 bg-surface-card"
            aria-describedby="ai-focus-hint"
          />
        </Field>
        <Field label="Рівень групи" htmlFor="ai-level">
          <Select
            id="ai-level"
            value={level}
            onChange={(event) => {
              const next = LEVELS.find((item) => item === event.target.value);
              if (next) setLevel(next);
            }}
            className="bg-surface-card"
          >
            {LEVELS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Button
          variant="secondary"
          onClick={compose}
          disabled={status.kind === "loading"}
          aria-describedby="ai-price"
        >
          {status.kind === "loading" ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-5 motion-safe:animate-spin"
            />
          ) : (
            <Sparkles aria-hidden="true" className="size-5" />
          )}
          {status.kind === "loading" ? "Складаю…" : "Скласти з ШІ"}
        </Button>
        <p id="ai-price" className="text-sm text-ink-muted">
          Платно: {DRAFT_PRICE_NOTE}
        </p>
      </div>
      <div aria-live="polite" className="mt-3 text-sm">
        {status.kind === "done" && (
          <p className="font-semibold text-ink">
            Готово: чернетку додано у форму (вийшло ≈{" "}
            {status.cents.toFixed(2).replace(".", ",")} цента). Перевірте слова,
            речення для ігор, ігри й сценарій нижче.
          </p>
        )}
        {status.kind === "loading" && (
          <p className="text-ink-muted">ШІ складає чернетку, це до хвилини…</p>
        )}
      </div>
      {status.kind === "error" && (
        <p
          role="alert"
          className="mt-3 flex items-center gap-2 text-sm font-semibold text-ink-danger"
        >
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
          {status.message}
        </p>
      )}
    </section>
  );
};
