"use client";

import {
  ArrowLeftRight,
  BookmarkPlus,
  Lightbulb,
  Plus,
  Volume2,
  X,
} from "lucide-react";
import { useId, useState } from "react";
import { MY_FOLDER } from "@/components/grammar-folder-tile";
import { GrammarTopicPicker } from "@/components/grammar-topic-picker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import {
  findGrammarTemplate,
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
  const [isPicking, setIsPicking] = useState(false);
  const pickerId = useId();
  const active = Math.min(activeIndex, drafts.length - 1);
  const draft = drafts[active] ?? emptyGrammarDraft();

  const patch = (changes: Partial<GrammarDraft>) =>
    onChange(
      drafts.map((item, index) =>
        index === active ? { ...item, ...changes } : item,
      ),
    );

  const pickTemplate = (template: GrammarTemplate | CustomGrammarTemplate) => {
    const isSameTopic =
      template.id !== "custom" && draft.templateId === template.id;
    if (isSameTopic) {
      setIsPicking(false);
      return;
    }

    const hasText = draft.title || draft.rule || draft.examplesText.trim();
    if (hasText && !window.confirm("Замінити тему? Ваші зміни в ній зникнуть."))
      return;
    patch({
      templateId: template.id,
      title: template.title,
      rule: template.rule,
      uses: structuredClone(template.uses ?? []),
      table: template.table ? structuredClone(template.table) : undefined,
      examples: template.examples,
      examplesText: template.examples.join("\n"),
      signalText: (template.signalWords ?? []).join(", "),
    });
    setTemplateSaved(false);
    setIsPicking(false);
  };

  const pickById = (id: string) => {
    const template =
      customTemplates.find((item) => item.id === id) ?? findGrammarTemplate(id);
    if (template) pickTemplate(template);
  };

  const createTopic = (title: string) =>
    pickTemplate({
      id: "custom",
      title,
      rule: "",
      examples: [],
    });

  const deleteTemplate = ({ id, title }: { id: string; title: string }) => {
    if (window.confirm(`Видалити «${title}» зі списку «Мої»?`))
      removeGrammarTemplate(id);
  };

  const addTopic = () => {
    onChange([...drafts, emptyGrammarDraft()]);
    setActiveIndex(drafts.length);
    setIsPicking(true);
  };

  const removeTopic = (index: number) => {
    if (!window.confirm("Видалити цю тему граматики з юніту?")) return;
    const next = drafts.filter((_, itemIndex) => itemIndex !== index);
    onChange(next.length > 0 ? next : [emptyGrammarDraft()]);
    setActiveIndex(Math.max(0, index - 1));
    setIsPicking(false);
  };

  const hasContent = Boolean(draft.templateId || draft.title || draft.rule);
  const isPickerShown = isPicking || !hasContent;
  // One empty topic is not worth a tab yet.
  const shownTabs = drafts.length > 1 || hasContent ? drafts : [];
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
          {shownTabs.map((item, index) => (
            <div key={item.key} className="flex items-center">
              <button
                type="button"
                role="tab"
                aria-selected={index === active}
                onClick={() => {
                  setActiveIndex(index);
                  setIsPicking(false);
                }}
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
          {hasContent && drafts.length < MAX_TOPICS && (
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
        {hasContent && (
          <button
            type="button"
            aria-expanded={isPicking}
            aria-controls={pickerId}
            onClick={() => setIsPicking((prev) => !prev)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
          >
            <ArrowLeftRight
              aria-hidden="true"
              className="size-4"
              strokeWidth={2.5}
            />
            Замінити тему
          </button>
        )}
        <div id={pickerId} hidden={!isPickerShown} className="mt-3">
          {isPickerShown && (
            <GrammarTopicPicker
              key={draft.key}
              ownFolders={[
                {
                  name: MY_FOLDER,
                  topics: customTemplates.map(({ id, title }) => ({
                    id,
                    title: title || "Без назви",
                  })),
                },
              ]}
              isPicked={({ id }) => id === draft.templateId}
              onPick={({ id }) => pickById(id)}
              onCreate={createTopic}
              canCreateUnnamed
              deletable={{ folder: MY_FOLDER, onDelete: deleteTemplate }}
            />
          )}
        </div>
        {hasContent && (
          <div className="mt-6 grid gap-6 border-t-2 border-line pt-6 lg:grid-cols-[1.3fr_1fr]">
            <div className="flex min-w-0 flex-col gap-5">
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
                hint="Через кому"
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
                    <p className="text-sm font-bold text-ink">Будова</p>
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
                <div>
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
                hint="По одному в рядку"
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
              <div className="flex flex-wrap items-center gap-3">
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
                  Зберегти в «Мої»
                </Button>
                <p role="status" className="text-sm text-ink-muted">
                  {templateSaved && "Збережено"}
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
        )}
      </div>
    </Card>
  );
};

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
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold text-ink">Коли вживаємо</legend>
      <ul className="flex flex-col gap-2">
        {uses.map((use, index) => (
          <li
            key={index}
            className="grid grid-cols-[1fr_auto] items-center gap-2 max-sm:[&>:nth-child(2)]:row-start-2 sm:grid-cols-[1fr_1.4fr_auto]"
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
    className="min-w-0 self-start rounded-[24px] bg-lime-100 p-5"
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
        <div className="overflow-x-auto rounded-[14px] border-2 border-line">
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
