"use client";

import { BookmarkPlus, Lightbulb, Plus, Volume2, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import {
  GRAMMAR_GROUPS,
  GRAMMAR_TEMPLATES,
  type GrammarTemplate,
} from "@/lib/catalog/grammar-templates";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import {
  newId,
  removeGrammarTemplate,
  saveGrammarTemplate,
  type CustomGrammarTemplate,
  type GrammarBlock,
  type GrammarTable,
  type GrammarUse,
} from "@/lib/teacher-store";
import { GrammarTableEditor } from "./grammar-table-editor";

/** One grammar topic while it's being edited: free text for examples and signal words. */
export type GrammarDraft = GrammarBlock & {
  key: string;
  examplesText: string;
  signalText: string;
};

export const toGrammarDraft = (block: GrammarBlock): GrammarDraft => ({
  ...block,
  key: newId(),
  examplesText: block.examples.join("\n"),
  signalText: (block.signalWords ?? []).join(", "),
});

export const emptyGrammarDraft = (): GrammarDraft =>
  toGrammarDraft({ title: "", rule: "", examples: [] });

export const fromGrammarDraft = (draft: GrammarDraft): GrammarBlock => ({
  title: draft.title.trim(),
  rule: draft.rule.trim(),
  templateId: draft.templateId,
  table: draft.table,
  uses: (draft.uses ?? []).filter(
    (use) => use.label.trim() || use.example.trim(),
  ),
  signalWords: draft.signalText
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean),
  examples: draft.examplesText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean),
});

const MAX_TOPICS = 4;

type GrammarSectionProps = {
  drafts: GrammarDraft[];
  onChange: (drafts: GrammarDraft[]) => void;
  customTemplates: CustomGrammarTemplate[];
};

/** Grammar of the unit: one or several topics as tabs, each from a ready type or the teacher's own. */
export const GrammarSection = ({
  drafts,
  onChange,
  customTemplates,
}: GrammarSectionProps) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [templateSaved, setTemplateSaved] = useState(false);
  const active = Math.min(activeIndex, drafts.length - 1);
  const draft = drafts[active] ?? emptyGrammarDraft();

  const patch = (changes: Partial<GrammarDraft>) =>
    onChange(
      drafts.map((item, index) =>
        index === active ? { ...item, ...changes } : item,
      ),
    );

  const pickTemplate = (template: GrammarTemplate | CustomGrammarTemplate) => {
    const hasContent = draft.title || draft.rule || draft.examplesText.trim();
    if (
      hasContent &&
      draft.templateId !== template.id &&
      !window.confirm("Замінити цю тему новим видом граматики?")
    )
      return;
    patch({
      templateId: template.id,
      title: template.id === "custom" ? "" : template.title,
      rule: template.rule,
      uses: structuredClone(template.uses ?? []),
      table: template.table ? structuredClone(template.table) : undefined,
      examples: template.examples,
      examplesText: template.examples.join("\n"),
      signalText: (template.signalWords ?? []).join(", "),
    });
    setTemplateSaved(false);
  };

  const addTopic = () => {
    onChange([...drafts, emptyGrammarDraft()]);
    setActiveIndex(drafts.length);
  };

  const removeTopic = (index: number) => {
    if (!window.confirm("Видалити цю тему граматики з юніту?")) return;
    const next = drafts.filter((_, itemIndex) => itemIndex !== index);
    onChange(next.length > 0 ? next : [emptyGrammarDraft()]);
    setActiveIndex(Math.max(0, index - 1));
  };

  const hasContent = Boolean(draft.templateId || draft.title);
  const examples = draft.examplesText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const signalWords = draft.signalText
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);

  return (
    <Card>
      <header className="mb-5 flex flex-wrap items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-lime-200 text-lime-700">
          <Lightbulb aria-hidden="true" className="size-5" strokeWidth={2.25} />
        </span>
        <h2 className="font-display text-xl font-bold text-ink">Граматика</h2>
        <div
          role="tablist"
          aria-label="Теми граматики"
          className="ml-2 flex flex-wrap items-center gap-2"
        >
          {drafts.map((item, index) => (
            <div key={item.key} className="flex items-center">
              <button
                type="button"
                role="tab"
                aria-selected={index === active}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "rounded-full border-2 px-4 py-1.5 text-sm font-bold focus-visible:outline-none focus-visible:shadow-focus",
                  index === active
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-line bg-surface-card text-ink hover:bg-surface-muted",
                )}
              >
                {item.title.trim() || `Тема ${index + 1}`}
              </button>
              {drafts.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeTopic(index)}
                  aria-label={`Видалити тему «${item.title.trim() || `Тема ${index + 1}`}»`}
                  className="ml-0.5 flex size-7 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
                >
                  <X
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={2.5}
                  />
                </button>
              )}
            </div>
          ))}
          {drafts.length < MAX_TOPICS && (
            <button
              type="button"
              onClick={addTopic}
              className="inline-flex items-center gap-1 rounded-full border-2 border-dashed border-line-control px-3 py-1.5 text-sm font-bold text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Ще тема
            </button>
          )}
        </div>
      </header>

      <div
        role="tabpanel"
        aria-label={draft.title.trim() || `Тема ${active + 1}`}
      >
        <GrammarPicker
          current={draft.templateId}
          onPick={pickTemplate}
          customTemplates={customTemplates}
          onRemoveCustom={removeGrammarTemplate}
        />
        {hasContent ? (
          <div className="mt-6 grid grid-cols-[1.3fr_1fr] gap-6 border-t-2 border-line pt-6">
            <div className="flex flex-col gap-5">
              <Field label="Тема" htmlFor={`grammar-title-${draft.key}`}>
                <TextInput
                  id={`grammar-title-${draft.key}`}
                  value={draft.title}
                  onChange={(event) => patch({ title: event.target.value })}
                  autoComplete="off"
                />
              </Field>
              <Field
                label="Правило простими словами"
                htmlFor={`grammar-rule-${draft.key}`}
                hint="Діти побачать це перед вправами"
              >
                <TextArea
                  id={`grammar-rule-${draft.key}`}
                  value={draft.rule}
                  onChange={(event) => patch({ rule: event.target.value })}
                  className="min-h-24"
                  aria-describedby={`grammar-rule-${draft.key}-hint`}
                />
              </Field>
              <UsesEditor
                uses={draft.uses ?? []}
                onChange={(uses) => patch({ uses })}
              />
              <Field
                label="Слова-підказки"
                htmlFor={`grammar-signal-${draft.key}`}
                hint="Через кому. Підказують, що тут потрібна саме ця граматика."
              >
                <TextInput
                  id={`grammar-signal-${draft.key}`}
                  value={draft.signalText}
                  onChange={(event) =>
                    patch({ signalText: event.target.value })
                  }
                  placeholder="always, usually, often, every day"
                  aria-describedby={`grammar-signal-${draft.key}-hint`}
                  autoComplete="off"
                />
              </Field>
              {draft.table ? (
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-sm font-bold text-ink">
                      Будова · як утворюється (можна міняти клітинки, рядки й
                      колонки)
                    </p>
                    <button
                      type="button"
                      onClick={() => patch({ table: undefined })}
                      className="shrink-0 text-sm font-bold text-ink-muted underline-offset-4 hover:text-ink-danger hover:underline focus-visible:outline-none focus-visible:shadow-focus"
                    >
                      Прибрати таблицю
                    </button>
                  </div>
                  <GrammarTableEditor
                    table={draft.table}
                    onChange={(table) => patch({ table })}
                  />
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 rounded-[16px] border-2 border-dashed border-line-strong px-4 py-3">
                  <p className="text-sm text-ink-muted">
                    Таблиці немає: для цієї теми вона не потрібна.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        table: {
                          columns: ["Колонка 1", "Колонка 2"],
                          rows: [["", ""]],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-line-strong bg-surface-card px-4 py-2 text-sm font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <Plus
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2.5}
                    />
                    Додати таблицю
                  </button>
                </div>
              )}
              <Field
                label="Приклади"
                htmlFor={`grammar-examples-${draft.key}`}
                hint="По одному в рядку. З них будуються «Пропущене слово» і «Порядок слів»."
              >
                <TextArea
                  id={`grammar-examples-${draft.key}`}
                  value={draft.examplesText}
                  onChange={(event) =>
                    patch({ examplesText: event.target.value })
                  }
                  className="min-h-28"
                  aria-describedby={`grammar-examples-${draft.key}-hint`}
                />
              </Field>
              <div className="flex flex-wrap items-center gap-3 rounded-[16px] bg-surface-muted px-4 py-3">
                <Button
                  variant="secondary"
                  onClick={() => {
                    saveGrammarTemplate(fromGrammarDraft(draft));
                    setTemplateSaved(true);
                  }}
                  className="bg-surface-card py-2 text-base"
                >
                  <BookmarkPlus
                    aria-hidden="true"
                    className="size-5"
                    strokeWidth={2.25}
                  />
                  Зберегти як мій вид
                </Button>
                <p role="status" className="text-sm text-ink-muted">
                  {templateSaved
                    ? "Збережено. Тепер цей вид є в колонці «Мої» для всіх юнітів."
                    : "Щоб обирати цю граматику в інших юнітах одним кліком."}
                </p>
              </div>
            </div>
            <GrammarPreview
              title={draft.title}
              rule={draft.rule}
              uses={draft.uses ?? []}
              signalWords={signalWords}
              table={draft.table}
              examples={examples}
            />
          </div>
        ) : (
          <p className="mt-5 rounded-[20px] bg-surface-muted px-5 py-4 text-ink-muted">
            Оберіть вид вище: ми заповнимо правило, коли вживаємо, будову й
            приклади, а праворуч покажемо, як це побачать діти. Якщо в юніті дві
            теми, натисніть «Ще тема».
          </p>
        )}
      </div>
    </Card>
  );
};

type GrammarPickerProps = {
  current?: string;
  onPick: (template: GrammarTemplate | CustomGrammarTemplate) => void;
  customTemplates: CustomGrammarTemplate[];
  onRemoveCustom: (id: string) => void;
};

const chipClass = (selected: boolean) =>
  cn(
    "w-full rounded-[14px] border-2 px-3 py-2 text-left text-sm font-bold transition-[transform,background-color] focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.98]",
    selected
      ? "border-brand-600 bg-brand-600 text-white"
      : "border-line bg-surface-card text-ink hover:border-lime-300 hover:bg-lime-100",
  );

/** Choose a grammar type; the system fills everything to edit. The teacher's own types sit in "Мої". */
const GrammarPicker = ({
  current,
  onPick,
  customTemplates,
  onRemoveCustom,
}: GrammarPickerProps) => (
  <div className="flex flex-col gap-4">
    <p className="text-sm text-ink-muted">
      <span className="font-bold text-ink">Вид граматики.</span> Оберіть, і ми
      заповнимо правило, коли вживаємо, будову й приклади. Усе можна змінити під
      свій урок, а свій варіант зберегти в «Мої».
    </p>
    <div className="grid grid-cols-6 gap-3">
      {GRAMMAR_GROUPS.map((group) => (
        <div key={group} className="flex flex-col gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            {group}
          </p>
          {GRAMMAR_TEMPLATES.filter((template) => template.group === group).map(
            (template) => (
              <button
                key={template.id}
                type="button"
                aria-pressed={current === template.id}
                onClick={() => onPick(template)}
                className={chipClass(current === template.id)}
              >
                {template.title}
              </button>
            ),
          )}
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
          Мої
        </p>
        {customTemplates.length === 0 ? (
          <p className="rounded-[14px] border-2 border-dashed border-line-strong px-3 py-2 text-xs text-ink-muted">
            Тут будуть ваші види. Заповніть граматику й натисніть «Зберегти як
            мій вид».
          </p>
        ) : (
          customTemplates.map((template) => (
            <div key={template.id} className="relative">
              <button
                type="button"
                aria-pressed={current === template.id}
                onClick={() => onPick(template)}
                className={cn(chipClass(current === template.id), "pr-8")}
              >
                {template.title || "Без назви"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Видалити вид «${template.title || "Без назви"}» зі списку «Мої»?`,
                    )
                  )
                    onRemoveCustom(template.id);
                }}
                aria-label={`Видалити мій вид «${template.title || "Без назви"}»`}
                className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
              >
                <X aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);

type UsesEditorProps = {
  uses: GrammarUse[];
  onChange: (uses: GrammarUse[]) => void;
};

/** "When we use it": a reason plus an example, e.g. "Звички й рутина — I get up at 7." */
const UsesEditor = ({ uses, onChange }: UsesEditorProps) => {
  const update = (index: number, patch: Partial<GrammarUse>) =>
    onChange(
      uses.map((use, useIndex) =>
        useIndex === index ? { ...use, ...patch } : use,
      ),
    );

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-ink">Коли вживаємо</legend>
      <ul className="flex flex-col gap-2">
        {uses.map((use, index) => (
          <li
            key={index}
            className="grid grid-cols-[1fr_1.4fr_auto] items-center gap-2"
          >
            <TextInput
              aria-label={`Випадок ${index + 1}: коли вживаємо`}
              value={use.label}
              onChange={(event) => update(index, { label: event.target.value })}
              placeholder="Звички й рутина"
              className="py-2 text-sm"
            />
            <TextInput
              aria-label={`Випадок ${index + 1}: приклад`}
              value={use.example}
              onChange={(event) =>
                update(index, { example: event.target.value })
              }
              placeholder="I get up at 7 o'clock."
              lang="en"
              className="py-2 text-sm italic"
            />
            <button
              type="button"
              onClick={() =>
                onChange(uses.filter((_, useIndex) => useIndex !== index))
              }
              aria-label={`Видалити випадок ${index + 1}`}
              className="flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange([...uses, { label: "", example: "" }])}
        className="mt-2 inline-flex items-center gap-1.5 rounded-full border-2 border-line-strong px-4 py-2 text-sm font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
      >
        <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
        Випадок
      </button>
    </fieldset>
  );
};

type GrammarPreviewProps = {
  title: string;
  rule: string;
  uses: GrammarUse[];
  signalWords: string[];
  table?: GrammarTable;
  examples: string[];
};

/** How children will see the grammar card before the exercises. */
const GrammarPreview = ({
  title,
  rule,
  uses,
  signalWords,
  table,
  examples,
}: GrammarPreviewProps) => (
  <aside
    aria-label="Так побачать діти"
    className="self-start rounded-[24px] bg-lime-100 p-5"
  >
    <p className="mb-3 text-xs font-bold uppercase tracking-wide text-lime-700">
      Так побачать діти
    </p>
    <div className="flex flex-col gap-4 rounded-[20px] bg-surface-card p-4">
      <p className="font-display text-xl font-bold text-ink">
        {title || "Тема"}
      </p>
      {rule && (
        <p className="rounded-[14px] bg-brand-50 px-3 py-2 text-sm text-ink">
          💡 {rule}
        </p>
      )}
      {uses.some((use) => use.label || use.example) && (
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-muted">
            Коли вживаємо
          </p>
          <ul className="flex flex-col gap-1.5">
            {uses
              .filter((use) => use.label || use.example)
              .map((use, index) => (
                <li
                  key={index}
                  className="rounded-[12px] bg-surface-muted px-3 py-1.5 text-sm"
                >
                  <span className="font-bold text-ink">{use.label}</span>
                  {use.example && (
                    <span className="block italic text-ink-muted">
                      {use.example}
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </div>
      )}
      {signalWords.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-muted">
            Слова-підказки
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {signalWords.map((word) => (
              <li
                key={word}
                className="rounded-full bg-lime-200 px-2.5 py-0.5 text-xs font-bold text-lime-700"
              >
                {word}
              </li>
            ))}
          </ul>
        </div>
      )}
      {table && table.rows.length > 0 && (
        <p className="-mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">
          Будова
        </p>
      )}
      {table && table.rows.length > 0 && (
        <div className="overflow-hidden rounded-[14px] border-2 border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-100">
              <tr>
                {table.columns.map((column, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="px-2.5 py-1.5 font-bold text-brand-900"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-t border-line">
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className={cn(
                        "px-2.5 py-1.5 text-ink",
                        cellIndex === 0 && "font-semibold",
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {examples.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {examples.map((example, index) => (
            <li
              key={`${example}-${index}`}
              className="flex items-center gap-2 text-sm text-ink"
            >
              <button
                type="button"
                onClick={() => speakEnglish(example)}
                aria-label={`Послухати: ${example}`}
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700 hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <Volume2
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2.5}
                />
              </button>
              {example}
            </li>
          ))}
        </ul>
      )}
    </div>
  </aside>
);
