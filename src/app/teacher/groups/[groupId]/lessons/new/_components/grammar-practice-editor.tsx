"use client";

import { X } from "lucide-react";
import { Field, TextArea, TextInput } from "@/components/ui/field";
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
  return (
    <section
      aria-labelledby="practice-title"
      className="flex flex-col gap-4 rounded-[20px] border-2 border-lime-300 bg-surface-card p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id="practice-title" className="text-sm font-bold text-ink">
            Речення уроку для граматичних ігор
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            Ігри беруть спершу ці речення, потім вправи системи. Рядок, що не
            підходить під формат, просто не потрапить у гру.
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Прибрати речення уроку"
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </button>
      </div>
      <Field label="Тема" htmlFor="practice-topic">
        <TextInput
          id="practice-topic"
          value={value.title}
          onChange={(event) => onChange({ title: event.target.value })}
          autoComplete="off"
        />
      </Field>
      <Field
        label="Правило для пояснення (необов’язково)"
        htmlFor="practice-rule"
        hint="Покажеться на екрані «Пояснення», якщо в системі немає картки для цієї теми."
      >
        <TextArea
          id="practice-rule"
          value={value.rule}
          onChange={(event) => onChange({ rule: event.target.value })}
          className="min-h-20"
          aria-describedby="practice-rule-hint"
        />
      </Field>
      <Field
        label={`Обери форму · гратиме ${counts.choose}`}
        htmlFor="practice-choose"
        hint="Речення з ___ | правильна форма | неправильна | неправильна"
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
        label={`Збери речення · гратиме ${counts.order}`}
        htmlFor="practice-order"
        hint="Одне правильне речення в рядку, від трьох слів."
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
        label={`Знайди помилку · гратиме ${counts.mistakes}`}
        htmlFor="practice-mistakes"
        hint="Речення з однією помилкою | неправильне слово | як правильно"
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
          Не потрапить у гру рядків: {counts.skipped}. Перевірте формат.
        </p>
      )}
    </section>
  );
};
