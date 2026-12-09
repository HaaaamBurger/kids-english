"use client";

import { BookOpen, LoaderCircle, Plus, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/plural";
import { teacherAuthHeaders } from "@/lib/teacher-auth-headers";
import type { UnitSection, WordGroup } from "@/lib/teacher-store";
import {
  groupsFromSections,
  newWordGroupId,
  OTHER_GROUP_ID,
  OTHER_GROUP_TITLE,
  termKey,
  termOfLine,
} from "@/lib/word-groups";
import {
  WORD_GROUPS_PRICE_NOTE,
  WordGroupsSchema,
  type WordGroupsRequest,
} from "@/lib/word-groups-schema";

type WordGroupsEditorProps = {
  /** The lesson's word lines, "term — translation". */
  words: string[];
  groups: WordGroup[];
  onChange: (groups: WordGroup[]) => void;
  /** The unit's lessons from the book (1.1, 1.2…): their words make ready topics. */
  sections: UnitSection[];
  minWords: number;
};

type AiStatus =
  { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string };

const pluralWords = (count: number) => plural(count, "слово", "слова", "слів");

/** Topics with their words in the form's order; words in no topic go to "Інші слова". */
const sortWords = (terms: string[], groups: WordGroup[]) => {
  const placed = new Set<string>();
  const sorted = groups.map((group) => {
    const keys = new Set(group.terms.map(termKey));
    const own = terms.filter((term) => {
      const key = termKey(term);
      if (!keys.has(key) || placed.has(key)) return false;
      placed.add(key);
      return true;
    });
    return { group, terms: own };
  });
  return { sorted, rest: terms.filter((term) => !placed.has(termKey(term))) };
};

/** Takes the word out of every topic and, unless it goes to "Інші слова", puts it into the target. */
const moveTerms = (groups: WordGroup[], terms: string[], targetId: string) => {
  const keys = new Set(terms.map(termKey));
  return groups.map((group) => {
    const kept = group.terms.filter((term) => !keys.has(termKey(term)));
    return group.id === targetId
      ? { ...group, terms: [...kept, ...terms] }
      : { ...group, terms: kept };
  });
};

/**
 * "Слова за темами": the lesson's words sorted into topics, so a game can play one topic.
 * Topics come from the book's lessons, from the AI or by hand; the teacher renames and moves words.
 */
export const WordGroupsEditor = ({
  words,
  groups,
  onChange,
  sections,
  minWords,
}: WordGroupsEditorProps) => {
  const terms = [
    ...new Map(
      words.map((line) => [termKey(termOfLine(line)), termOfLine(line)]),
    ).values(),
  ].filter(Boolean);
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState("");
  const [aiStatus, setAiStatus] = useState<AiStatus>({ kind: "idle" });
  const { sorted, rest } = sortWords(terms, groups);
  const bookGroups = groupsFromSections(sections, words);
  const hasGroups = groups.length > 0;
  const selectedKeys = new Set(selected.map(termKey));
  const liveSelected = terms.filter((term) => selectedKeys.has(termKey(term)));

  const toggle = (term: string) =>
    setSelected((prev) =>
      prev.some((item) => termKey(item) === termKey(term))
        ? prev.filter((item) => termKey(item) !== termKey(term))
        : [...prev, term],
    );

  const addGroup = (title = "Нова тема", withTerms: string[] = []) => {
    const group = { id: newWordGroupId(), title, terms: [] };
    onChange(
      withTerms.length > 0
        ? moveTerms([...groups, group], withTerms, group.id)
        : [...groups, group],
    );
    return group.id;
  };

  const moveSelected = () => {
    if (liveSelected.length === 0) return;
    if (target === "new") addGroup("Нова тема", liveSelected);
    else onChange(moveTerms(groups, liveSelected, target || OTHER_GROUP_ID));
    setSelected([]);
  };

  const sortWithAi = async () => {
    setAiStatus({ kind: "loading" });
    try {
      const response = await fetch("/api/word-groups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(await teacherAuthHeaders()),
        },
        body: JSON.stringify({
          words: words.slice(0, 200),
        } satisfies WordGroupsRequest),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          body && typeof body === "object" && "error" in body
            ? String(body.error)
            : `Помилка сервера (${response.status}).`;
        setAiStatus({ kind: "error", message });
        return;
      }
      const draft = WordGroupsSchema.safeParse(body);
      if (!draft.success) {
        setAiStatus({
          kind: "error",
          message: "ШІ повернув незрозумілу відповідь. Спробуйте ще раз.",
        });
        return;
      }
      onChange(
        draft.data.groups.map((group) => ({
          id: newWordGroupId(),
          title: group.title.trim() || "Тема",
          terms: group.terms,
        })),
      );
      setSelected([]);
      setAiStatus({ kind: "idle" });
    } catch {
      setAiStatus({
        kind: "error",
        message:
          "Немає зв’язку із сервером. Перевірте інтернет і спробуйте ще раз.",
      });
    }
  };

  return (
    <section
      aria-labelledby="word-groups-title"
      className="flex flex-col gap-3 rounded-[20px] bg-surface-muted p-4"
    >
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h3
          id="word-groups-title"
          className="text-sm font-bold text-ink"
          aria-live="polite"
        >
          {terms.length} {pluralWords(terms.length)}
          {hasGroups &&
            ` · ${groups.length} ${plural(groups.length, "тема", "теми", "тем")}`}
        </h3>
        {terms.length < minWords && (
          <span className="text-sm font-semibold text-ink-muted">
            · потрібно щонайменше {minWords}
          </span>
        )}
      </div>

      {terms.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Тут слова з’являться кубиками, так їх бачитимуть діти.
        </p>
      ) : (
        <>
          <p className="text-sm text-ink-muted">
            {hasGroups
              ? "Натисніть на слова, щоб вибрати, і перенесіть їх в іншу тему. У кроці 3 для кожної гри можна вибрати тему."
              : "Багато слів? Розкладіть їх за темами: тоді кожна гра може йти лише на одній темі."}
          </p>
          <div className="flex flex-wrap gap-2">
            {bookGroups.length > 1 && (
              <Button
                variant="secondary"
                className="px-4 py-2 text-sm"
                onClick={() => onChange(bookGroups)}
              >
                <BookOpen
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2.5}
                />
                Теми з розділів книги
              </Button>
            )}
            {terms.length >= 2 && (
              <Button
                variant="secondary"
                className="px-4 py-2 text-sm"
                onClick={sortWithAi}
                disabled={aiStatus.kind === "loading"}
                aria-describedby="word-groups-price"
              >
                {aiStatus.kind === "loading" ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                    strokeWidth={2.5}
                  />
                ) : (
                  <Sparkles
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={2.5}
                  />
                )}
                {hasGroups
                  ? "Розкласти заново з ШІ"
                  : "Розкласти за темами з ШІ"}
              </Button>
            )}
            <Button
              variant="secondary"
              className="px-4 py-2 text-sm"
              onClick={() => addGroup()}
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Нова тема
            </Button>
            {hasGroups && (
              <Button
                variant="secondary"
                className="px-4 py-2 text-sm"
                onClick={() => {
                  onChange([]);
                  setSelected([]);
                }}
              >
                Без тем
              </Button>
            )}
          </div>
          <p id="word-groups-price" className="text-xs text-ink-muted">
            ШІ: {WORD_GROUPS_PRICE_NOTE}. Надсилаються лише слова. Теми можна
            виправити перед збереженням.
          </p>
          {aiStatus.kind === "error" && (
            <p role="alert" className="text-sm font-semibold text-ink-danger">
              {aiStatus.message}
            </p>
          )}

          {hasGroups ? (
            <div className="flex flex-col gap-3">
              {sorted.map(({ group, terms: own }) => (
                <GroupBlock
                  key={group.id}
                  id={group.id}
                  title={group.title}
                  terms={own}
                  selectedKeys={selectedKeys}
                  onToggle={toggle}
                  onRename={(title) =>
                    onChange(
                      groups.map((item) =>
                        item.id === group.id ? { ...item, title } : item,
                      ),
                    )
                  }
                  onRemove={() =>
                    onChange(groups.filter((item) => item.id !== group.id))
                  }
                />
              ))}
              {rest.length > 0 && (
                <GroupBlock
                  id={OTHER_GROUP_ID}
                  title={OTHER_GROUP_TITLE}
                  terms={rest}
                  selectedKeys={selectedKeys}
                  onToggle={toggle}
                />
              )}
            </div>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {terms.map((term) => (
                <li
                  key={termKey(term)}
                  lang="en"
                  className="rounded-full border-2 border-b-4 border-brand-200 bg-surface-card px-3 py-1 text-sm font-bold text-ink"
                >
                  {term}
                </li>
              ))}
            </ul>
          )}

          {hasGroups && liveSelected.length > 0 && (
            <div
              role="group"
              aria-label="Перенести вибрані слова"
              className="sticky bottom-24 z-20 flex flex-wrap items-center gap-2 rounded-[16px] border-2 border-brand-300 bg-surface-card p-3 shadow-lg"
            >
              <span className="text-sm font-bold text-ink">
                Вибрано {liveSelected.length} {pluralWords(liveSelected.length)}
              </span>
              <label
                htmlFor="word-groups-target"
                className="text-sm font-semibold text-ink-muted"
              >
                Перенести в
              </label>
              <select
                id="word-groups-target"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                className="max-w-full min-w-0 rounded-[12px] border-2 border-line bg-surface-card px-3 py-1.5 text-sm font-bold text-ink focus-visible:outline-none focus-visible:shadow-focus"
              >
                <option value="">{OTHER_GROUP_TITLE}</option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.title}
                  </option>
                ))}
                <option value="new">+ Нова тема</option>
              </select>
              <Button className="px-4 py-1.5 text-sm" onClick={moveSelected}>
                Перенести
              </Button>
              <Button
                variant="secondary"
                className="px-4 py-1.5 text-sm"
                onClick={() => setSelected([])}
              >
                Скасувати
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

type GroupBlockProps = {
  id: string;
  title: string;
  terms: string[];
  selectedKeys: Set<string>;
  onToggle: (term: string) => void;
  /** None for "Інші слова": it can't be renamed or removed. */
  onRename?: (title: string) => void;
  onRemove?: () => void;
};

const GroupBlock = ({
  id,
  title,
  terms,
  selectedKeys,
  onToggle,
  onRename,
  onRemove,
}: GroupBlockProps) => (
  <div className="rounded-[16px] border-2 border-line bg-surface-card p-3">
    <div className="mb-2 flex items-center gap-2">
      {onRename ? (
        <input
          aria-label="Назва теми"
          value={title}
          maxLength={60}
          onChange={(event) => onRename(event.target.value)}
          className="min-w-0 flex-1 rounded-[10px] border-2 border-transparent px-2 py-1 font-display font-bold text-ink hover:border-line focus-visible:border-brand-500 focus-visible:outline-none"
        />
      ) : (
        <span className="flex-1 px-2 py-1 font-display font-bold text-ink-muted">
          {title}
        </span>
      )}
      <span className="text-sm font-semibold text-ink-muted tabular-nums">
        {terms.length}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Прибрати тему «${title}» (слова перейдуть в «${OTHER_GROUP_TITLE}»)`}
          className="flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </button>
      )}
    </div>
    {terms.length > 0 ? (
      <ul
        className="flex flex-wrap gap-2"
        aria-label={`Слова теми «${title}»`}
        data-group={id}
      >
        {terms.map((term) => {
          const picked = selectedKeys.has(termKey(term));
          return (
            <li key={termKey(term)}>
              <button
                type="button"
                lang="en"
                aria-pressed={picked}
                onClick={() => onToggle(term)}
                className={cn(
                  "rounded-full border-2 border-b-4 px-3 py-1 text-sm font-bold focus-visible:outline-none focus-visible:shadow-focus",
                  picked
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-brand-200 bg-surface-card text-ink hover:border-brand-300",
                )}
              >
                {term}
              </button>
            </li>
          );
        })}
      </ul>
    ) : (
      <p className="px-2 text-sm text-ink-muted">
        Порожня тема: виберіть слова й перенесіть сюди.
      </p>
    )}
  </div>
);
