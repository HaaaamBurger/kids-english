"use client";

import { X } from "lucide-react";
import { useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { TextArea, TextInput } from "@/components/ui/field";
import { newId, type VocabItem } from "@/lib/teacher-store";

type TermSeparator = "tab" | "comma" | "dash" | "custom";
type RowSeparator = "newline" | "semicolon";

const TERM_SEPARATORS: { value: TermSeparator; label: string }[] = [
  { value: "tab", label: "Табуляція (як у Quizlet)" },
  { value: "dash", label: "Тире —" },
  { value: "comma", label: "Кома" },
  { value: "custom", label: "Свій" },
];

const ROW_SEPARATORS: { value: RowSeparator; label: string }[] = [
  { value: "newline", label: "Новий рядок" },
  { value: "semicolon", label: "Крапка з комою" },
];

const PREVIEW_LIMIT = 8;

const splitTerm = (
  row: string,
  separator: TermSeparator,
  custom: string,
): [string, string] => {
  const pattern =
    separator === "tab"
      ? "\t"
      : separator === "comma"
        ? ","
        : separator === "dash"
          ? /\s*[—–-]\s*/
          : custom || "\t";
  const [term = "", ...rest] = row.split(pattern);
  return [term.trim(), rest.join(" ").trim()];
};

/** Parses pasted text into cards the way Quizlet's import does. */
export const parseImport = (
  text: string,
  termSeparator: TermSeparator,
  rowSeparator: RowSeparator,
  custom: string,
) =>
  text
    .split(rowSeparator === "newline" ? "\n" : ";")
    .map((row) => row.trim())
    .filter(Boolean)
    .map((row) => splitTerm(row, termSeparator, custom))
    .filter(([term]) => term.length > 0)
    .map(([term, translation]): VocabItem => ({
      id: newId(),
      term,
      translation,
    }));

type VocabImportDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  onImport: (items: VocabItem[]) => void;
};

export const VocabImportDialog = ({
  dialogRef,
  onImport,
}: VocabImportDialogProps) => {
  const [text, setText] = useState("");
  const [termSeparator, setTermSeparator] = useState<TermSeparator>("tab");
  const [rowSeparator, setRowSeparator] = useState<RowSeparator>("newline");
  const [custom, setCustom] = useState("");
  const items = parseImport(text, termSeparator, rowSeparator, custom);
  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="vocab-import-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-full max-w-4xl rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="relative flex flex-col gap-5 p-7">
        <button
          type="button"
          onClick={close}
          aria-label="Закрити"
          className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
        </button>
        <div>
          <h2
            id="vocab-import-title"
            className="font-display text-2xl font-bold"
          >
            Імпорт слів
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Вставте слова з Quizlet, Word, Google Таблиць чи нотаток. У Quizlet:
            набір → «…» → Експорт → «Скопіювати текст».
          </p>
        </div>

        <div className="grid grid-cols-[1.2fr_1fr] gap-6">
          <div className="flex flex-col gap-4">
            <label htmlFor="vocab-import-text" className="text-sm font-bold">
              Текст для імпорту
            </label>
            <TextArea
              id="vocab-import-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={"kitchen\tкухня\nbedroom\tспальня\nsofa\tдиван"}
              className="min-h-56 font-mono text-sm"
            />
            <div className="grid grid-cols-2 gap-4">
              <fieldset>
                <legend className="mb-2 text-sm font-bold">
                  Між словом і перекладом
                </legend>
                <div className="flex flex-col gap-1.5">
                  {TERM_SEPARATORS.map((option) => (
                    <label
                      key={option.value}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="radio"
                        name="term-separator"
                        checked={termSeparator === option.value}
                        onChange={() => setTermSeparator(option.value)}
                        className="size-4 accent-brand-600"
                      />
                      {option.label}
                    </label>
                  ))}
                  {termSeparator === "custom" && (
                    <TextInput
                      aria-label="Свій розділювач"
                      value={custom}
                      onChange={(event) => setCustom(event.target.value)}
                      placeholder=":"
                      className="mt-1 py-2"
                    />
                  )}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-bold">Між картками</legend>
                <div className="flex flex-col gap-1.5">
                  {ROW_SEPARATORS.map((option) => (
                    <label
                      key={option.value}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="radio"
                        name="row-separator"
                        checked={rowSeparator === option.value}
                        onChange={() => setRowSeparator(option.value)}
                        className="size-4 accent-brand-600"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-[20px] bg-surface-muted p-4">
            <p className="text-sm font-bold" aria-live="polite">
              Знайдено карток: {items.length}
            </p>
            {items.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Тут з’явиться прев’ю, щойно вставите текст.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {items.slice(0, PREVIEW_LIMIT).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-card px-3 py-2"
                  >
                    <span className="truncate font-display font-bold">
                      {item.term}
                    </span>
                    <span className="truncate text-sm text-ink-muted">
                      {item.translation || "без перекладу"}
                    </span>
                  </li>
                ))}
                {items.length > PREVIEW_LIMIT && (
                  <li className="text-sm text-ink-muted">
                    і ще {items.length - PREVIEW_LIMIT}…
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={close}>
            Скасувати
          </Button>
          <Button
            disabled={items.length === 0}
            onClick={() => {
              onImport(items);
              setText("");
              close();
            }}
          >
            Імпортувати {items.length > 0 ? items.length : ""}
          </Button>
        </div>
      </div>
    </dialog>
  );
};
