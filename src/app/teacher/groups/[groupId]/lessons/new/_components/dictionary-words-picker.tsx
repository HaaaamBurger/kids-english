"use client";

import { BookMarked, Check, Folder, FolderOpen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { groupDictionary } from "@/lib/group-dictionary";
import { plural } from "@/lib/plural";
import { useTeacherState, type DictionaryWord } from "@/lib/teacher-store";
import { termKey } from "@/lib/word-groups";

type DictionaryWordsPickerProps = {
  groupId: string;
  /** The lesson's unit: its folder opens first. */
  unitId?: string;
  /** Terms already in the lesson, in termKey form. */
  presentKeys: Set<string>;
  /** Adds the words to the lesson, into a topic named after the folder. */
  onAdd: (folderTitle: string, words: DictionaryWord[]) => void;
  /** Takes the words (termKey form) out of the lesson. */
  onRemove: (keys: string[]) => void;
};

const pluralWords = (count: number) => plural(count, "слово", "слова", "слів");

/**
 * The lesson's words come from the group's «Словник»: a folder per unit of the book or lesson.
 * Tap a word to take it into the lesson, tap again to leave it out.
 */
export const DictionaryWordsPicker = ({
  groupId,
  unitId,
  presentKeys,
  onAdd,
  onRemove,
}: DictionaryWordsPickerProps) => {
  const state = useTeacherState();
  const group = state.groups.find((item) => item.id === groupId);
  const folders = group
    ? groupDictionary(state, group).dictionary.folders.filter(
        (folder) => folder.words.length > 0,
      )
    : [];
  const unitFolder = folders.find(
    (folder) => folder.unitId === unitId && folder.source === "unit",
  );
  const [pickedId, setPickedId] = useState<string | null>(null);
  const folder =
    folders.find((item) => item.id === pickedId) ?? unitFolder ?? folders[0];

  if (!folder) {
    return (
      <div className="flex items-start gap-3 rounded-[16px] bg-surface-muted p-4 text-sm text-ink-muted">
        <BookMarked
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-brand-600"
        />
        <p>
          Словник групи поки порожній. Додайте слова в «Словник» або заповніть
          юніт книги.{" "}
          <Link
            href={`/teacher/groups/${groupId}/dictionary`}
            className="font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            Відкрити словник
          </Link>
        </p>
      </div>
    );
  }

  const toggleWord = (word: DictionaryWord) => {
    const key = termKey(word.term);
    if (presentKeys.has(key)) onRemove([key]);
    else onAdd(folder.title, [word]);
  };
  const takenOf = (words: DictionaryWord[]) =>
    words.filter((word) => presentKeys.has(termKey(word.term))).length;
  const isFewFolders = folders.length <= FEW_FOLDERS;
  const folderTabs = folders.map((item) => (
    <FolderTab
      key={item.id}
      title={item.title}
      total={item.words.length}
      taken={takenOf(item.words)}
      isOpen={item.id === folder.id}
      isCompact={isFewFolders}
      onOpen={() => setPickedId(item.id)}
    />
  ));

  return (
    <div className={cn("grid gap-4", !isFewFolders && "grid-cols-[240px_1fr]")}>
      <div
        id="words"
        tabIndex={-1}
        role="tablist"
        aria-orientation={isFewFolders ? "horizontal" : "vertical"}
        aria-label="Папки словника"
        className={cn(
          "flex gap-2 focus-visible:outline-none",
          isFewFolders ? "flex-wrap" : "max-h-[480px] flex-col overflow-y-auto",
        )}
      >
        {folderTabs}
      </div>

      <div
        role="tabpanel"
        aria-label={folder.title}
        className="max-h-[480px] overflow-y-auto rounded-[20px] bg-surface-muted"
      >
        <p className="sticky top-0 z-10 bg-surface-muted px-4 pt-4 pb-2 font-display text-lg font-bold text-ink">
          {folder.title}{" "}
          <span className="font-sans text-sm font-semibold text-ink-muted tabular-nums">
            у уроці {takenOf(folder.words)} з {folder.words.length}
          </span>
        </p>
        <div className="flex flex-col gap-4 px-4 pb-4">
          {kindGroupsOf(folder.words).map((part) => (
            <WordKindGroup
              key={part.kind}
              title={KIND_TITLES[part.kind]}
              words={part.words}
              presentKeys={presentKeys}
              onToggle={toggleWord}
              onAddAll={() =>
                onAdd(
                  folder.title,
                  part.words.filter(
                    (word) => !presentKeys.has(termKey(word.term)),
                  ),
                )
              }
              onRemoveAll={() =>
                onRemove(part.words.map((word) => termKey(word.term)))
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/** With this many folders or fewer they sit in a row above the words, not in a column. */
const FEW_FOLDERS = 4;
/** A word, a phrase («make a wish») or a whole sentence: the games use them differently. */
type WordKind = "word" | "phrase" | "sentence";
const KIND_TITLES: Record<WordKind, string> = {
  word: "Слова",
  phrase: "Фрази",
  sentence: "Речення",
};
const KIND_ORDER: WordKind[] = ["word", "phrase", "sentence"];
const PHRASE_MIN_WORDS = 3;

const kindOf = (term: string): WordKind => {
  if (/[.!?…]$/.test(term.trim()) || term.includes("…")) return "sentence";
  return term.trim().split(/\s+/).length >= PHRASE_MIN_WORDS
    ? "phrase"
    : "word";
};

const kindGroupsOf = (words: DictionaryWord[]) =>
  KIND_ORDER.map((kind) => ({
    kind,
    words: words.filter((word) => kindOf(word.term) === kind),
  })).filter((part) => part.words.length > 0);

type WordKindGroupProps = {
  title: string;
  words: DictionaryWord[];
  presentKeys: Set<string>;
  onToggle: (word: DictionaryWord) => void;
  onAddAll: () => void;
  onRemoveAll: () => void;
};

const WordKindGroup = ({
  title,
  words,
  presentKeys,
  onToggle,
  onAddAll,
  onRemoveAll,
}: WordKindGroupProps) => {
  const taken = words.filter((word) =>
    presentKeys.has(termKey(word.term)),
  ).length;
  const isAllTaken = taken === words.length;

  return (
    <section aria-label={title}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h4 className="text-xs font-bold tracking-wide text-ink-muted uppercase">
          {title}{" "}
          <span className="tabular-nums">
            {taken} / {words.length}
          </span>
        </h4>
        <button
          type="button"
          onClick={isAllTaken ? onRemoveAll : onAddAll}
          className="rounded-full px-2.5 py-1 text-xs font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
        >
          {isAllTaken ? "Прибрати всі" : "Додати всі"}
          <span className="sr-only"> {title.toLowerCase()}</span>
        </button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {words.map((word) => (
          <li key={word.term}>
            <WordChip
              word={word}
              isTaken={presentKeys.has(termKey(word.term))}
              onToggle={() => onToggle(word)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
};

type FolderTabProps = {
  title: string;
  total: number;
  taken: number;
  isOpen: boolean;
  /** A short chip in a row (few folders) instead of a full row in the column. */
  isCompact: boolean;
  onOpen: () => void;
};

/** A folder of the group's «Словник»: how many of its words the lesson already has. */
const FolderTab = ({
  title,
  total,
  taken,
  isOpen,
  isCompact,
  onOpen,
}: FolderTabProps) => (
  <button
    type="button"
    role="tab"
    aria-selected={isOpen}
    onClick={onOpen}
    className={cn(
      "flex shrink-0 items-center gap-3 rounded-[16px] border-2 px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:shadow-focus",
      isOpen
        ? "border-brand-600 bg-brand-50"
        : "border-line bg-surface-card hover:border-brand-500",
      isCompact && "pr-4",
    )}
  >
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-[12px]",
        taken > 0
          ? "bg-brand-600 text-white"
          : "bg-surface-muted text-ink-brand",
      )}
    >
      {isOpen ? (
        <FolderOpen className="size-5" strokeWidth={2.25} />
      ) : (
        <Folder className="size-5" strokeWidth={2.25} />
      )}
    </span>
    <span className="flex min-w-0 flex-col">
      <span className="truncate font-bold text-ink">{title}</span>
      <span className="text-xs font-semibold text-ink-muted tabular-nums">
        {taken > 0
          ? `у уроці ${taken} з ${total}`
          : `${total} ${pluralWords(total)}`}
      </span>
    </span>
  </button>
);

type WordChipProps = {
  word: DictionaryWord;
  isTaken: boolean;
  onToggle: () => void;
};

const WordChip = ({ word, isTaken, onToggle }: WordChipProps) => (
  <button
    type="button"
    aria-pressed={isTaken}
    onClick={onToggle}
    className={cn(
      "flex items-center gap-1.5 rounded-[12px] border-2 px-3 py-1.5 text-left transition-[transform,background-color] focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
      isTaken
        ? "border-brand-600 bg-brand-50"
        : "border-line bg-surface-card hover:border-brand-500",
    )}
  >
    {isTaken && (
      <Check
        aria-hidden="true"
        className="size-4 text-brand-600"
        strokeWidth={3}
      />
    )}
    <span lang="en" className="font-bold text-ink">
      {word.term}
    </span>
    {word.translation && (
      <span className="text-sm text-ink-muted">{word.translation}</span>
    )}
  </button>
);
