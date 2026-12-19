"use client";

import { LoaderCircle, Sparkles, TriangleAlert } from "lucide-react";
import { teacherAuthHeaders } from "@/lib/teacher-auth-headers";
import { useState } from "react";
import {
  Asterisk,
  MarkerLoop,
  Sparkles as SparklesDoodle,
} from "@/components/hero-doodles";
import { ChunkySelect } from "@/components/ui/chunky-select";
import { cn } from "@/lib/cn";
import { LEVELS, type Level } from "@/lib/catalog/levels";
import { plural } from "@/lib/plural";
import {
  DRAFT_PRICE_NOTE,
  LessonDraftSchema,
  MATERIAL_MAX_LENGTH,
  type LessonDraft,
  type LessonDraftRequest,
} from "@/lib/lesson-draft-schema";

type AiDraftPanelProps = {
  /** What the form already knows; the panel adds the teacher's focus and the level. */
  request: Omit<LessonDraftRequest, "focus" | "level" | "material">;
  groupLevel: Level;
  /** isSorted: the draft is the teacher's own material put in its places, not a new lesson. */
  onDraft: (draft: LessonDraft, isSorted: boolean) => void;
};

type Mode = "compose" | "sort";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; shelves: string[] }
  | { kind: "error"; message: string };

const FOCUS_MAX_LENGTH = 400;
/** One tap instead of typing the most common wishes. */
const IDEAS = [
  { label: "Простіші речення", tone: "bg-sky-100 text-sky-700" },
  { label: "Смішні приклади", tone: "bg-pink-100 text-pink-700" },
  { label: "Більше про дітей", tone: "bg-peach-100 text-peach-700" },
];
const LEVEL_OPTIONS = LEVELS.map((item) => ({ value: item, label: item }));

const MODES: { value: Mode; label: string }[] = [
  { value: "compose", label: "ШІ придумає" },
  { value: "sort", label: "Маю свій матеріал" },
];

/** What the draft put where: «8 слів», «12 речень»… Only the shelves that got something. */
const filledShelves = (draft: LessonDraft) => {
  const sentences =
    draft.choose.length + draft.order.length + draft.mistakes.length;
  const questions = draft.speakingQuestions.length;
  return [
    draft.words.length > 0 &&
      `${draft.words.length} ${plural(draft.words.length, "слово", "слова", "слів")}`,
    draft.grammar.rule.trim() && `правило: ${draft.grammar.title}`,
    sentences > 0 &&
      `${sentences} ${plural(sentences, "речення", "речення", "речень")} для ігор`,
    questions > 0 &&
      `${questions} ${plural(questions, "питання", "питання", "питань")}`,
  ].filter((shelf): shelf is string => Boolean(shelf));
};

/** "Скласти з ШІ": asks the server for a draft and hands it to the form. Nothing is saved here. */
export const AiDraftPanel = ({
  request,
  groupLevel,
  onDraft,
}: AiDraftPanelProps) => {
  const [mode, setMode] = useState<Mode>("compose");
  const [material, setMaterial] = useState("");
  const [focus, setFocus] = useState("");
  const [level, setLevel] = useState<Level>(groupLevel);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const isOwn = request.source === "own";
  const isSorting = mode === "sort";
  const topic =
    request.topic ||
    (isSorting ? "See the material" : isOwn ? focus.trim().slice(0, 160) : "");

  const compose = async () => {
    if (isSorting && !material.trim()) {
      setStatus({ kind: "error", message: "Спершу вставте свій матеріал" });
      return;
    }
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
          focus: isSorting ? "" : focus.trim(),
          level,
          material: isSorting ? material.trim() : "",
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
      onDraft(draft.data, isSorting);
      if (isSorting) setMaterial("");
      setStatus({ kind: "done", shelves: filledShelves(draft.data) });
    } catch {
      setStatus({
        kind: "error",
        message:
          "Немає зв’язку із сервером. Перевірте інтернет і спробуйте ще раз.",
      });
    }
  };

  const addIdea = (idea: string) =>
    setFocus((prev) =>
      (prev.trim() ? `${prev.trim()}, ${idea.toLowerCase()}` : idea).slice(
        0,
        FOCUS_MAX_LENGTH,
      ),
    );
  // Without a topic the focus stands in for it, and a wish like "funny examples" is not a topic.
  const ideas = request.topic && !isSorting ? IDEAS : [];
  const isLoading = status.kind === "loading";

  return (
    <section
      aria-labelledby="ai-draft-title"
      className="relative mt-5 overflow-hidden rounded-[24px] bg-brand-600 p-6 text-white"
    >
      <MarkerLoop className="-top-6 right-24 w-64 text-brand-500" />
      <Asterisk className="top-5 right-52 size-9 rotate-12 text-pink-100" />
      <SparklesDoodle className="top-16 right-40 size-12 text-lime-300" />
      <div className="relative flex min-h-32 flex-col justify-center pr-36">
        <h3 id="ai-draft-title" className="font-display text-3xl font-bold">
          Помічник ШІ
        </h3>
        <p className="mt-1 max-w-72 text-lg">
          {isSorting
            ? "Розкладе ваш текст на слова, граматику й речення"
            : isOwn
              ? "Придумає слова, граматику й речення"
              : "Придумає речення зі словами уроку"}
        </p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/mascot/poses/write-outline.webp"
        alt=""
        className="pointer-events-none absolute top-4 right-5 h-40"
      />

      <div className="relative rounded-[22px] border-[3px] border-b-[7px] border-brand-300 bg-surface-card p-3 has-[textarea:focus]:border-lime-300">
        <div
          role="group"
          aria-label="Що зробити"
          className="mb-2 inline-flex gap-1 rounded-full bg-brand-100 p-1"
        >
          {MODES.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={mode === item.value}
              onClick={() => {
                setMode(item.value);
                setStatus({ kind: "idle" });
              }}
              className="rounded-full px-4 py-1.5 text-sm font-bold text-brand-800 focus-visible:outline-none focus-visible:shadow-focus aria-pressed:bg-brand-600 aria-pressed:text-white"
            >
              {item.label}
            </button>
          ))}
        </div>
        {isSorting ? (
          <>
            <label htmlFor="ai-material" className="sr-only">
              Ваш матеріал
            </label>
            <textarea
              id="ai-material"
              value={material}
              rows={7}
              maxLength={MATERIAL_MAX_LENGTH}
              onChange={(event) => setMaterial(event.target.value)}
              placeholder={
                "Слова, правило, речення, питання: у будь-якому порядку\n\ncarrot, potato, soup\nsome: +, any: − ?\nThere ___ (be) some milk.\nWhat do you eat for breakfast?"
              }
              className="block w-full resize-y rounded-[14px] bg-transparent px-3 py-2 font-semibold text-ink placeholder:font-medium placeholder:text-ink-subtle focus:outline-none"
            />
          </>
        ) : (
          <>
            <label htmlFor="ai-focus" className="sr-only">
              {isOwn
                ? "Що діти не знають або плутають"
                : "На чому зосередитись"}
            </label>
            <textarea
              id="ai-focus"
              value={focus}
              rows={2}
              maxLength={FOCUS_MAX_LENGTH}
              onChange={(event) => setFocus(event.target.value)}
              placeholder={
                isOwn
                  ? "Що діти плутають? Наприклад: am, is, are"
                  : "На чому зосередитись? Можна лишити порожнім"
              }
              className="block w-full resize-none rounded-[14px] bg-transparent px-3 py-2 font-semibold text-ink placeholder:font-medium placeholder:text-ink-subtle focus:outline-none"
            />
          </>
        )}
        {ideas.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2 px-1">
            {ideas.map(({ label, tone }) => (
              <button
                key={label}
                type="button"
                onClick={() => addIdea(label)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-bold transition-transform hover:-rotate-2 focus-visible:outline-none focus-visible:shadow-focus",
                  tone,
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <ChunkySelect
            look="compact"
            label="Рівень групи"
            value={level}
            options={LEVEL_OPTIONS}
            onChange={(value) => {
              const next = LEVELS.find((item) => item === value);
              if (next) setLevel(next);
            }}
          />
          <div className="flex items-center gap-3">
            <span id="ai-price" className="text-sm text-ink-muted">
              {DRAFT_PRICE_NOTE}
            </span>
            <button
              type="button"
              onClick={compose}
              disabled={isLoading}
              aria-describedby="ai-price"
              className="inline-flex items-center gap-2 rounded-[18px] border-[3px] border-b-[7px] border-lime-500 bg-lime-300 px-6 py-2 font-display text-xl font-bold text-ink transition-transform hover:bg-lime-200 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 disabled:opacity-70"
            >
              {isLoading ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-5 motion-safe:animate-spin"
                />
              ) : (
                <Sparkles
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={2.5}
                />
              )}
              {isLoading
                ? isSorting
                  ? "Розкладаю…"
                  : "Складаю…"
                : isSorting
                  ? "Розкласти з ШІ"
                  : "Скласти з ШІ"}
            </button>
          </div>
        </div>
      </div>

      <p
        role="status"
        className={cn(
          "font-bold text-lime-300",
          status.kind === "done" && "mt-4",
        )}
      >
        {status.kind === "done" &&
          (status.shelves.length > 0
            ? `Готово: ${status.shelves.join(", ")}. Перевірте вище`
            : "У матеріалі не знайшлося нічого для уроку")}
      </p>
      {status.kind === "error" && (
        <p
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-[14px] bg-pink-100 px-4 py-2 text-sm font-semibold text-ink-danger"
        >
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
          {status.message}
        </p>
      )}
    </section>
  );
};
