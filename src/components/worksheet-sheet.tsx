"use client";

import { ChevronDown, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useStoredPhoto } from "@/components/word-photo";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import {
  FIELD_KINDS,
  isFieldRight,
  isScored,
  type WorksheetField,
  type WorksheetPage,
} from "@/lib/worksheets";

/** Where a field sits on the page, and a font that grows with the page (container units). */
export const fieldStyle = (
  field: WorksheetField,
  page: WorksheetPage,
): CSSProperties => ({
  left: `${field.x}%`,
  top: `${field.y}%`,
  width: `${field.w}%`,
  height: `${field.h}%`,
  fontSize: `max(11px, ${((field.h * page.height) / page.width) * 0.55}cqw)`,
});

/** The page picture: the lesson copy has it inside, the library keeps it in the photo storage. */
export const PageImage = ({
  page,
  alt,
}: {
  page: WorksheetPage;
  alt: string;
}) => {
  const stored = useStoredPhoto(page.dataUrl ? undefined : page.photoId);
  const src =
    page.dataUrl ?? (stored.status === "ready" ? stored.url : undefined);
  if (!src) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-surface-muted text-sm font-bold text-ink-muted">
        {stored.status === "loading" ? "" : "Картинки немає на цьому пристрої"}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a local data/blob picture, nothing to optimise
    <img
      src={src}
      alt={alt}
      draggable={false}
      className="absolute inset-0 size-full select-none"
    />
  );
};

type SheetProps = {
  title: string;
  pages: WorksheetPage[];
  values: Record<string, string>;
  onChange?: (fieldId: string, value: string) => void;
  /** Shows right and wrong answers; fields can't be changed any more. */
  checked?: boolean;
  /** Shown beside the sheet until it is checked; then the mistakes take its place. */
  aside?: ReactNode;
  /** Smaller page, for the teacher looking it over. */
  compact?: boolean;
};

type Mistake = { field: WorksheetField; name: string; right: string };

const rightAnswerOf = (field: WorksheetField) =>
  field.kind === "choice"
    ? field.options?.[field.correct ?? -1]
    : field.answer?.split("/")[0];

/** A worksheet as children see it: the teacher's pictures with fields to write in or choose. */
export const WorksheetSheet = ({
  title,
  pages,
  values,
  onChange,
  checked = false,
  aside,
  compact = false,
}: SheetProps) => {
  const [openId, setOpenId] = useState<string | null>(null);
  // Fields are numbered through all pages: 1, 2, 3… unless the field carries the worksheet's own number.
  const firstNumber = pages.map((_, index) =>
    pages.slice(0, index).reduce((sum, page) => sum + page.fields.length, 1),
  );
  const nameOf = (pageIndex: number, fieldIndex: number, field: WorksheetField) =>
    field.label ?? String((firstNumber[pageIndex] ?? 1) + fieldIndex);

  const mistakes: Mistake[] = checked
    ? pages.flatMap((page, pageIndex) =>
        page.fields.flatMap((field, fieldIndex) => {
          const right = rightAnswerOf(field);
          if (!isScored(field) || !right || isFieldRight(field, values[field.id] ?? ""))
            return [];
          return [{ field, name: nameOf(pageIndex, fieldIndex, field), right }];
        }),
      )
    : [];
  const scored = pages.some((page) => page.fields.some(isScored));
  const side = checked ? (
    scored && <Mistakes mistakes={mistakes} openId={openId} onOpen={setOpenId} />
  ) : (
    aside
  );

  return (
    <div
      className={cn(
        "grid w-full items-start gap-5",
        Boolean(side) &&
          (compact
            ? "lg:grid-cols-[minmax(0,40rem)_minmax(18rem,26rem)]"
            : "lg:grid-cols-[minmax(0,1fr)_19rem]"),
      )}
    >
      <div
        className={cn(
          "flex w-full flex-col gap-4 justify-self-center",
          compact ? "max-w-2xl" : "max-w-3xl",
        )}
      >
        {pages.map((page, pageIndex) => (
          <div
            key={page.id}
            className="relative w-full overflow-hidden rounded-[16px] border-2 border-line bg-white [container-type:inline-size]"
            style={{ aspectRatio: `${page.width} / ${page.height}` }}
          >
            <PageImage
              page={page}
              alt={pages.length > 1 ? `${title}, сторінка ${pageIndex + 1}` : title}
            />
            {page.fields.map((field, fieldIndex) => (
              <SheetField
                key={field.id}
                field={field}
                page={page}
                label={`${nameOf(pageIndex, fieldIndex, field)}. ${FIELD_KINDS[field.kind].title}`}
                value={values[field.id] ?? ""}
                onChange={(value) => onChange?.(field.id, value)}
                checked={checked}
                readOnly={checked || !onChange}
                open={openId === field.id}
                onOpen={() => setOpenId(field.id)}
              />
            ))}
          </div>
        ))}
      </div>
      {Boolean(side) && <div className="lg:sticky lg:top-4">{side}</div>}
    </div>
  );
};

/** Beside the checked sheet: every mistake with the right answer and why, the tapped one lit up. */
const Mistakes = ({
  mistakes,
  openId,
  onOpen,
}: {
  mistakes: Mistake[];
  openId: string | null;
  onOpen: (id: string) => void;
}) => {
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!openId) return;
    listRef.current
      ?.querySelector(`[data-field="${openId}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [openId]);

  if (mistakes.length === 0) {
    return (
      <p
        role="status"
        className="rounded-card border-2 border-lime-500 bg-lime-50 p-5 font-display text-xl font-bold text-ink"
      >
        Усе правильно! 🎉
      </p>
    );
  }
  return (
    <section
      aria-label="Помилки"
      className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 overflow-hidden rounded-card border-2 border-line bg-surface-card p-4"
    >
      <h2 className="font-display text-xl font-bold text-ink">
        Помилки · {mistakes.length}
      </h2>
      <ul ref={listRef} className="-mx-1 flex flex-col gap-2 overflow-y-auto px-1 pb-1">
        {mistakes.map(({ field, name, right }) => (
          <li key={field.id} data-field={field.id}>
            <button
              type="button"
              onClick={() => onOpen(field.id)}
              aria-pressed={openId === field.id}
              className={cn(
                "flex w-full flex-col gap-1 rounded-[14px] border-2 px-3 py-2 text-left focus-visible:shadow-focus focus-visible:outline-none",
                openId === field.id
                  ? "border-brand-500 bg-brand-50"
                  : "border-line hover:bg-surface-muted",
              )}
            >
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-bold text-ink-muted">{name}</span>
                <span className="font-bold text-lime-800">✓ {right}</span>
              </span>
              {field.why?.trim() && (
                <span className="text-sm font-semibold text-ink">{field.why}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

type FieldProps = {
  field: WorksheetField;
  page: WorksheetPage;
  label: string;
  value: string;
  onChange: (value: string) => void;
  checked: boolean;
  readOnly: boolean;
  /** After checking: this mistake is the one shown beside the sheet. */
  open: boolean;
  onOpen: () => void;
};

/** Same look as the app's inputs (field.tsx), scaled down to sit on a printed line. */
const BOX =
  "absolute rounded-[8px] border-2 font-semibold text-ink placeholder:text-ink-subtle focus:border-brand-500 focus:bg-surface-card focus:shadow-focus focus:outline-none";

const SheetField = ({
  field,
  page,
  label,
  value,
  onChange,
  checked,
  readOnly,
  open,
  onOpen,
}: FieldProps) => {
  const style = fieldStyle(field, page);
  const scored = isScored(field);
  const right = checked && scored && isFieldRight(field, value);
  const wrong = checked && scored && !right && Boolean(rightAnswerOf(field));
  const tone = right
    ? "border-lime-600 bg-lime-100"
    : wrong
      ? cn("border-ink-danger bg-red-50", open && "shadow-focus")
      : "border-line-control bg-surface-muted";

  if (field.kind === "listen") {
    return (
      <button
        type="button"
        onClick={() => speakEnglish(field.text ?? "")}
        aria-label={`${label}: послухати`}
        style={style}
        className={cn(
          BOX,
          "flex items-center justify-center border-sky-600 bg-sky-100 text-sky-700 hover:bg-sky-200 active:scale-95",
        )}
      >
        <Volume2 aria-hidden="true" className="size-[1.6em]" strokeWidth={2.5} />
      </button>
    );
  }

  return (
    <>
      {field.kind === "choice" ? (
        <div className="absolute" style={style}>
          <select
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={readOnly}
            aria-label={label}
            className={cn(
              BOX,
              tone,
              "inset-0 size-full cursor-pointer appearance-none pr-[1.1em] pl-[0.4em] text-center disabled:cursor-default disabled:opacity-100",
            )}
          >
            <option value="">…</option>
            {(field.options ?? []).map((option, index) => (
              <option key={index} value={String(index)}>
                {option}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            strokeWidth={3}
            className="pointer-events-none absolute top-1/2 right-[0.25em] size-[0.9em] -translate-y-1/2 text-brand-600"
          />
        </div>
      ) : field.kind === "open" ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          readOnly={readOnly}
          aria-label={label}
          lang="en"
          spellCheck={false}
          style={style}
          className={cn(BOX, tone, "resize-none px-[0.4em] leading-tight")}
        />
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          readOnly={readOnly}
          aria-label={label}
          lang="en"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          style={style}
          className={cn(BOX, tone, "px-[0.4em] text-center")}
        />
      )}
      {wrong && (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${label}: чому неправильно`}
          style={style}
          className="absolute z-10 cursor-pointer rounded-[8px] focus-visible:shadow-focus focus-visible:outline-none"
        />
      )}
    </>
  );
};
