"use client";

import { Plus, Sparkles, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TextInput } from "@/components/ui/field";
import { speakEnglish } from "@/lib/speak";
import { newId, type BilingualLine } from "@/lib/teacher-store";
import { translateWord } from "@/lib/translate";

const TYPING_PAUSE_MS = 700;

type BilingualListEditorProps = {
  idPrefix: string;
  lines: BilingualLine[];
  onChange: (lines: BilingualLine[]) => void;
  englishLabel: string;
  englishPlaceholder: string;
  ukrainianPlaceholder: string;
  addLabel: string;
  /** Quick beginnings the teacher can tap, e.g. "I can talk about ". */
  starters?: string[];
};

/** English lines with a Ukrainian translation that fills in by itself, plus 🔊. Used for phrases and unit goals. */
export const BilingualListEditor = ({
  idPrefix,
  lines,
  onChange,
  englishLabel,
  englishPlaceholder,
  ukrainianPlaceholder,
  addLabel,
  starters = [],
}: BilingualListEditorProps) => {
  const update = (id: string, patch: Partial<BilingualLine>) =>
    onChange(
      lines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    );

  const add = (english = "") => {
    const line: BilingualLine = { id: newId(), english, ukrainian: "" };
    onChange([...lines, line]);
    window.setTimeout(() => {
      const input = document.getElementById(`${idPrefix}-en-${line.id}`);
      if (input instanceof HTMLInputElement) {
        input.focus();
        input.setSelectionRange(english.length, english.length);
      }
    }, 0);
  };

  return (
    <div className="flex flex-col gap-3">
      {lines.length > 0 && (
        <ul className="flex flex-col gap-2">
          {lines.map((line, index) => (
            <BilingualRow
              key={line.id}
              idPrefix={idPrefix}
              line={line}
              index={index}
              englishLabel={englishLabel}
              englishPlaceholder={englishPlaceholder}
              ukrainianPlaceholder={ukrainianPlaceholder}
              onChange={(patch) => update(line.id, patch)}
              onRemove={() =>
                onChange(lines.filter((item) => item.id !== line.id))
              }
            />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => add()}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          {addLabel}
        </button>
        {starters.map((starter) => (
          <button
            key={starter}
            type="button"
            onClick={() => add(starter)}
            className="rounded-full border-2 border-line bg-surface-card px-3 py-1.5 text-sm font-semibold text-ink hover:border-lime-300 hover:bg-lime-100 focus-visible:outline-none focus-visible:shadow-focus"
          >
            {starter.trim()}…
          </button>
        ))}
      </div>
    </div>
  );
};

type BilingualRowProps = {
  idPrefix: string;
  line: BilingualLine;
  index: number;
  englishLabel: string;
  englishPlaceholder: string;
  ukrainianPlaceholder: string;
  onChange: (patch: Partial<BilingualLine>) => void;
  onRemove: () => void;
};

const BilingualRow = ({
  idPrefix,
  line,
  index,
  englishLabel,
  englishPlaceholder,
  ukrainianPlaceholder,
  onChange,
  onRemove,
}: BilingualRowProps) => {
  const [auto, setAuto] = useState(false);
  const latest = useRef(line);
  const lastTranslated = useRef<string | null>(null);

  useEffect(() => {
    latest.current = line;
  });

  // Translate shortly after typing stops, only into an empty Ukrainian field.
  useEffect(() => {
    const english = line.english.trim();
    const timer = window.setTimeout(async () => {
      if (
        !english ||
        lastTranslated.current === english ||
        latest.current.ukrainian.trim()
      )
        return;
      lastTranslated.current = english;
      const result = await translateWord(english);
      if (
        result.status === "ok" &&
        !latest.current.ukrainian.trim() &&
        latest.current.english.trim() === english
      ) {
        onChange({ ukrainian: result.suggestion });
        setAuto(true);
      }
    }, TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
    // onChange is recreated each render; the effect should only follow the English text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line.english]);

  return (
    <li className="grid grid-cols-[1.2fr_1fr_auto_auto] items-center gap-2 rounded-[16px] border-2 border-line bg-surface-card p-2">
      <TextInput
        id={`${idPrefix}-en-${line.id}`}
        aria-label={`${englishLabel} ${index + 1}`}
        value={line.english}
        onChange={(event) => onChange({ english: event.target.value })}
        placeholder={englishPlaceholder}
        lang="en"
        spellCheck
        className="py-2 font-semibold"
      />
      <div className="relative">
        <TextInput
          aria-label={`Переклад: ${englishLabel.toLowerCase()} ${index + 1}`}
          value={line.ukrainian}
          onChange={(event) => {
            onChange({ ukrainian: event.target.value });
            setAuto(false);
          }}
          placeholder={ukrainianPlaceholder}
          className="py-2 pr-24 text-sm"
        />
        {auto && (
          <span className="pointer-events-none absolute top-1/2 right-2 inline-flex -translate-y-1/2 items-center gap-0.5 rounded-full bg-brand-100 px-1.5 py-px text-[11px] font-bold text-brand-800">
            <Sparkles aria-hidden="true" className="size-3" strokeWidth={2.5} />
            авто
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => speakEnglish(line.english)}
        disabled={!line.english.trim()}
        aria-label={
          line.english.trim()
            ? `Послухати: ${line.english}`
            : "Послухати: порожньо"
        }
        className="flex size-10 items-center justify-center rounded-full bg-sky-100 text-sky-700 hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-40"
      >
        <Volume2 aria-hidden="true" className="size-5" strokeWidth={2.25} />
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Видалити ${englishLabel.toLowerCase()} ${index + 1}`}
        className="flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
      >
        <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
      </button>
    </li>
  );
};
