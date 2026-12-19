"use client";

import { ChevronDown, X } from "lucide-react";
import { useState } from "react";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/plural";
import { countPlayable, type PracticeText } from "@/lib/lesson-practice";

type GrammarPracticeEditorProps = {
  value: PracticeText;
  onChange: (patch: Partial<PracticeText>) => void;
  onRemove: () => void;
};

/** The lesson's own sentences for «Обери форму», «Збери речення» and «Знайди помилку». */
export const GrammarPracticeEditor = ({
  value,
  onChange,
  onRemove,
}: GrammarPracticeEditorProps) => {
  const counts = countPlayable(value);
  const total = counts.choose + counts.order + counts.mistakes;
  // Empty fields wait for the teacher; ready sentences stay folded.
  const [isOpen, setIsOpen] = useState(total === 0);
  return (
    <section
      aria-labelledby="practice-title"
      className="rounded-[20px] border-2 border-lime-300 bg-surface-card"
    >
      <div className="flex items-center gap-1 p-2">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="practice-fields"
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] px-2 py-1 text-left hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
        >
          <span className="flex flex-1 flex-col">
            <span id="practice-title" className="font-bold text-ink">
              Речення цього уроку
            </span>
            <span className="text-sm text-ink-muted">
              {total > 0
                ? `${total} ${plural(total, "речення", "речення", "речень")} для ігор`
                : "Ще порожньо"}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            strokeWidth={2.5}
            className={cn(
              "size-5 shrink-0 text-ink-muted transition-transform",
              isOpen && "rotate-180",
            )}
          />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Прибрати речення уроку"
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </button>
      </div>
      <div
        id="practice-fields"
        hidden={!isOpen}
        className="border-t-2 border-line p-4"
      >
        <div className="flex flex-col gap-4">
          <Field label="Тема" htmlFor="practice-topic">
            <TextInput
              id="practice-topic"
              value={value.title}
              onChange={(event) => onChange({ title: event.target.value })}
              autoComplete="off"
            />
          </Field>
          <Field label="Правило" htmlFor="practice-rule">
            <TextArea
              id="practice-rule"
              value={value.rule}
              onChange={(event) => onChange({ rule: event.target.value })}
              className="min-h-20"
              placeholder="Необов’язково"
            />
          </Field>
          <Field
            label={`Обери форму · ${counts.choose}`}
            htmlFor="practice-choose"
            hint="Речення з ___ | правильно | неправильно | неправильно"
          >
            <TextArea
              id="practice-choose"
              lang="en"
              value={value.choose}
              onChange={(event) => onChange({ choose: event.target.value })}
              placeholder="She ___ a book now. | is reading | reads | are reading"
              className="min-h-32 font-mono text-sm"
              aria-describedby="practice-choose-hint"
            />
          </Field>
          <Field
            label={`Збери речення · ${counts.order}`}
            htmlFor="practice-order"
            hint="Кожне речення з нового рядка"
          >
            <TextArea
              id="practice-order"
              lang="en"
              value={value.order}
              onChange={(event) => onChange({ order: event.target.value })}
              placeholder="Tom is playing football now."
              className="min-h-28 font-mono text-sm"
              aria-describedby="practice-order-hint"
            />
          </Field>
          <Field
            label={`Знайди помилку · ${counts.mistakes}`}
            htmlFor="practice-mistakes"
            hint="Речення | слово з помилкою | як правильно"
          >
            <TextArea
              id="practice-mistakes"
              lang="en"
              value={value.mistakes}
              onChange={(event) => onChange({ mistakes: event.target.value })}
              placeholder="She are reading a comic. | are | is"
              className="min-h-28 font-mono text-sm"
              aria-describedby="practice-mistakes-hint"
            />
          </Field>
          {counts.skipped > 0 && (
            <p className="text-xs font-semibold text-ink-danger">
              Рядків із помилкою у форматі: {counts.skipped}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
