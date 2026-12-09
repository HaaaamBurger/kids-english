"use client";

import {
  Languages,
  Sparkles,
  Trash2,
  TriangleAlert,
  Volume2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { WordPhotoButton } from "@/components/word-photo";
import { cn } from "@/lib/cn";
import { lookupWord, templateExample } from "@/lib/dictionary";
import { speakEnglish } from "@/lib/speak";
import { sameTranslation, translateWord } from "@/lib/translate";
import type { VocabItem } from "@/lib/teacher-store";

type VocabCardProps = {
  item: VocabItem;
  index: number;
  onChange: (patch: Partial<VocabItem>) => void;
  onRemove: () => void;
};

type AutoField = "translation" | "example" | "exampleTranslation";

/** Wait this long after the teacher stops typing before looking the word up. */
/** Short pause so the check runs almost while typing, without a request per letter. */
const TYPING_PAUSE_MS = 300;

const SMALL_LABEL =
  "flex items-center gap-1.5 text-xs font-bold text-ink-muted";
const INLINE_INPUT =
  "w-full rounded-lg border-2 border-transparent bg-surface-muted px-2.5 py-1.5 text-ink placeholder:font-normal placeholder:text-ink-subtle/70 hover:border-line focus:border-brand-500 focus:bg-surface-card focus:shadow-focus focus:outline-none";

const AutoBadge = () => (
  <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-100 px-1.5 py-px text-[11px] font-bold text-brand-800">
    <Sparkles aria-hidden="true" className="size-3" strokeWidth={2.5} />
    автоматично
  </span>
);

/**
 * One word of the unit. As soon as the teacher types a word, it is checked in a dictionary
 * (typos get highlighted) and the translation, an example sentence and its translation fill in
 * by themselves. Everything stays editable; auto-filled fields are marked.
 */
export const VocabCard = ({
  item,
  index,
  onChange,
  onRemove,
}: VocabCardProps) => {
  const id = item.id;
  const [autoFields, setAutoFields] = useState<AutoField[]>([]);
  const [misspelled, setMisspelled] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [translatorMissing, setTranslatorMissing] = useState(false);
  const latest = useRef(item);
  const lastFilledFor = useRef<string | null>(null);

  useEffect(() => {
    latest.current = item;
  });

  const markAuto = (field: AutoField) =>
    setAutoFields((prev) => (prev.includes(field) ? prev : [...prev, field]));
  const unmarkAuto = (field: AutoField) =>
    setAutoFields((prev) => prev.filter((value) => value !== field));

  const fillFromWord = async (term: string) => {
    const word = term.trim();
    if (!word || lastFilledFor.current === word) return;
    lastFilledFor.current = word;

    // Spelling first: the dictionary answers fast, the translator can take a few seconds.
    const lookupPromise = lookupWord(word);
    const translationPromise = translateWord(word);
    const lookup = await lookupPromise;
    if (latest.current.term.trim() !== word) return; // the teacher kept typing
    setMisspelled(lookup.status === "not-found");

    const translation = await translationPromise;
    if (latest.current.term.trim() !== word) return;
    setTranslatorMissing(translation.status === "unavailable");

    const patch: Partial<VocabItem> = {};
    if (translation.status === "ok") {
      if (!latest.current.translation.trim()) {
        patch.translation = translation.suggestion;
        markAuto("translation");
        setSuggestion(null);
      } else if (
        !sameTranslation(translation.suggestion, latest.current.translation)
      ) {
        setSuggestion(translation.suggestion);
      } else {
        setSuggestion(null);
      }
    }

    let example = latest.current.example?.trim() ?? "";
    if (!example && lookup.status === "found") {
      const generated =
        lookup.example ?? templateExample(word, lookup.partOfSpeech);
      if (generated) {
        example = generated;
        patch.example = generated;
        markAuto("example");
      }
    }

    // Show the word's translation and example right away; the example's translation follows.
    if (Object.keys(patch).length > 0) onChange(patch);

    if (example && !latest.current.exampleTranslation?.trim()) {
      const exampleTranslation = await translateWord(example);
      if (
        exampleTranslation.status === "ok" &&
        !latest.current.exampleTranslation?.trim()
      ) {
        onChange({ exampleTranslation: exampleTranslation.suggestion });
        markAuto("exampleTranslation");
      }
    }
  };

  // Look the word up shortly after the teacher stops typing.
  useEffect(() => {
    const term = item.term;
    if (!term.trim()) {
      const clear = window.setTimeout(() => setMisspelled(false), 0);
      return () => window.clearTimeout(clear);
    }
    const timer = window.setTimeout(
      () => void fillFromWord(term),
      TYPING_PAUSE_MS,
    );
    return () => window.clearTimeout(timer);
    // fillFromWord reads the latest item through a ref; re-running on every render would refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.term]);

  const translateExample = async () => {
    const example = latest.current.example?.trim();
    if (!example || latest.current.exampleTranslation?.trim()) return;
    const result = await translateWord(example);
    if (result.status === "ok") {
      onChange({ exampleTranslation: result.suggestion });
      markAuto("exampleTranslation");
    }
  };

  return (
    <li className="flex flex-col gap-3 rounded-[20px] border-2 border-line bg-surface-card p-4">
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-1">
          <input
            id={`emoji-${id}`}
            aria-label={`Емодзі для слова ${index + 1}`}
            value={item.emoji ?? ""}
            onChange={(event) =>
              onChange({ emoji: event.target.value.slice(0, 4) })
            }
            placeholder="🖼️"
            className="size-14 rounded-2xl border-2 border-line-control bg-surface-muted text-center text-3xl focus:border-brand-500 focus:shadow-focus focus:outline-none"
          />
          <label
            htmlFor={`emoji-${id}`}
            className="text-[11px] font-bold text-ink-muted"
          >
            Емодзі
          </label>
        </div>

        <div className="flex flex-col items-center gap-1">
          <WordPhotoButton term={item.term} />
          <span aria-hidden="true" className="text-[11px] font-bold text-ink-muted">
            Фото
          </span>
        </div>

        <div className="grid min-w-0 flex-1 gap-2">
          <div className="flex flex-col gap-0.5">
            <label htmlFor={`term-${id}`} className={SMALL_LABEL}>
              Слово англійською
            </label>
            <input
              id={`term-${id}`}
              aria-label={`Слово ${index + 1} англійською`}
              value={item.term}
              onChange={(event) => onChange({ term: event.target.value })}
              placeholder="напр. kitchen"
              spellCheck
              lang="en"
              aria-invalid={misspelled}
              aria-describedby={misspelled ? `term-warning-${id}` : undefined}
              className={cn(
                INLINE_INPUT,
                "font-display text-base font-bold",
                misspelled && "border-peach-700/60 bg-peach-100",
              )}
            />
            {misspelled && (
              <p
                id={`term-warning-${id}`}
                role="status"
                className="flex items-center gap-1 text-xs font-semibold text-peach-700"
              >
                <TriangleAlert
                  aria-hidden="true"
                  className="size-3.5 shrink-0"
                  strokeWidth={2.5}
                />
                Такого слова немає в словнику. Перевірте написання.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-0.5">
            <label htmlFor={`translation-${id}`} className={SMALL_LABEL}>
              Переклад {autoFields.includes("translation") && <AutoBadge />}
            </label>
            <input
              id={`translation-${id}`}
              aria-label={`Переклад слова ${index + 1}`}
              value={item.translation}
              onChange={(event) => {
                onChange({ translation: event.target.value });
                unmarkAuto("translation");
              }}
              placeholder="заповниться саме"
              className={`${INLINE_INPUT} text-sm font-semibold`}
            />
            {suggestion && (
              <p className="flex flex-wrap items-center gap-1 text-xs font-semibold text-ink-muted">
                <Languages
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-sky-700"
                  strokeWidth={2.5}
                />
                Перекладач пропонує:{" "}
                <span className="text-ink">{suggestion}</span>
                <button
                  type="button"
                  onClick={() => {
                    onChange({ translation: suggestion });
                    setSuggestion(null);
                  }}
                  className="ml-1 rounded-full bg-sky-100 px-2 py-0.5 font-bold text-sky-700 focus-visible:outline-none focus-visible:shadow-focus"
                >
                  Замінити
                </button>
              </p>
            )}
            {translatorMissing && !item.translation.trim() && (
              <p className="text-xs text-ink-muted">
                Автопереклад працює в Chrome. Тут впишіть переклад вручну.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Видалити слово ${index + 1}${item.term ? ` «${item.term}»` : ""}`}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.25} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-0.5">
          <label htmlFor={`example-${id}`} className={SMALL_LABEL}>
            Приклад {autoFields.includes("example") && <AutoBadge />}
          </label>
          <input
            id={`example-${id}`}
            aria-label={`Приклад речення для слова ${index + 1}`}
            value={item.example ?? ""}
            onChange={(event) => {
              onChange({ example: event.target.value });
              unmarkAuto("example");
            }}
            onBlur={() => void translateExample()}
            placeholder="заповниться саме"
            spellCheck
            lang="en"
            className={`${INLINE_INPUT} text-sm italic`}
          />
        </div>
        <div className="flex flex-col gap-0.5">
          <label htmlFor={`example-translation-${id}`} className={SMALL_LABEL}>
            Переклад прикладу{" "}
            {autoFields.includes("exampleTranslation") && <AutoBadge />}
          </label>
          <input
            id={`example-translation-${id}`}
            aria-label={`Переклад прикладу для слова ${index + 1}`}
            value={item.exampleTranslation ?? ""}
            onChange={(event) => {
              onChange({ exampleTranslation: event.target.value });
              unmarkAuto("exampleTranslation");
            }}
            placeholder="заповниться саме"
            className={`${INLINE_INPUT} text-sm`}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <SpeakButton text={item.term} label="Слово" />
        <SpeakButton text={item.example ?? ""} label="Приклад" />
      </div>
    </li>
  );
};

const SpeakButton = ({ text, label }: { text: string; label: string }) => {
  const empty = !text.trim();
  return (
    <button
      type="button"
      onClick={() => speakEnglish(text)}
      disabled={empty}
      aria-label={empty ? `${label}: порожньо` : `Послухати: ${text}`}
      className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1.5 text-sm font-bold text-sky-700 transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
    >
      <Volume2 aria-hidden="true" className="size-4" strokeWidth={2.25} />
      {label}
    </button>
  );
};
