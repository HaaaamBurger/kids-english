"use client";

import { Check, ChevronDown, Folder, FolderOpen, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { groupDictionary } from "@/lib/group-dictionary";
import { plural } from "@/lib/plural";
import {
  useTeacherState,
  type DictionaryFolder,
  type DictionaryWord,
} from "@/lib/teacher-store";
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

/** A long book has a folder per unit: the first ones show, the rest wait behind a button. */
const FOLDERS_SHOWN = 6;

/**
 * The lesson's words come from the group's «Словник»: a closed folder per unit of the book or lesson.
 * Take a whole folder in one tap, or open it with the arrow and pick words one by one.
 */
export const DictionaryWordsPicker = ({
  groupId,
  unitId,
  presentKeys,
  onAdd,
  onRemove,
}: DictionaryWordsPickerProps) => {
  const state = useTeacherState();
  const [openId, setOpenId] = useState<string | null>(null);
  const [isAllShown, setIsAllShown] = useState(false);
  const group = state.groups.find((item) => item.id === groupId);
  const isUnitFolder = (folder: DictionaryFolder) =>
    folder.source === "unit" && folder.unitId === unitId;
  // The lesson's own unit comes first; the rest keep the order of the dictionary.
  const folders = (
    group ? groupDictionary(state, group).dictionary.folders : []
  )
    .filter((folder) => folder.words.length > 0)
    .toSorted((a, b) => Number(isUnitFolder(b)) - Number(isUnitFolder(a)));
  const shown = isAllShown ? folders : folders.slice(0, FOLDERS_SHOWN);
  const hiddenCount = folders.length - shown.length;

  return (
    <div
      id="words"
      tabIndex={-1}
      role="group"
      aria-label="Папки словника"
      className="flex flex-col items-start gap-3 focus-visible:outline-none"
    >
      {folders.length > 0 && (
        <ul className="flex w-full flex-col gap-2">
          {shown.map((folder) => (
            <FolderRow
              key={folder.id}
              folder={folder}
              presentKeys={presentKeys}
              isOpen={folder.id === openId}
              onToggleOpen={() =>
                setOpenId(folder.id === openId ? null : folder.id)
              }
              onAdd={(words) => onAdd(folder.title, words)}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setIsAllShown(true)}
            className="rounded-full px-2 py-1 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
          >
            Ще {hiddenCount} {plural(hiddenCount, "папка", "папки", "папок")}
          </button>
        )}
        <Link
          href={`/teacher/groups/${groupId}/dictionary`}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          {folders.length > 0 ? "Нові слова" : "Додати слова в словник"}
          <span className="sr-only"> (відкриється в новій вкладці)</span>
        </Link>
      </div>
    </div>
  );
};

type FolderRowProps = {
  folder: DictionaryFolder;
  presentKeys: Set<string>;
  isOpen: boolean;
  onToggleOpen: () => void;
  onAdd: (words: DictionaryWord[]) => void;
  onRemove: (keys: string[]) => void;
};

/** One folder: closed it is a single line, the arrow shows its words. */
const FolderRow = ({
  folder,
  presentKeys,
  isOpen,
  onToggleOpen,
  onAdd,
  onRemove,
}: FolderRowProps) => {
  const wordsId = useId();
  const isTaken = (word: DictionaryWord) => presentKeys.has(termKey(word.term));
  const total = folder.words.length;
  const taken = folder.words.filter(isTaken).length;
  const isAllTaken = taken === total;
  const addMissing = (words: DictionaryWord[]) =>
    onAdd(words.filter((word) => !isTaken(word)));
  const removeWords = (words: DictionaryWord[]) =>
    onRemove(words.map((word) => termKey(word.term)));
  const FolderIcon = isOpen ? FolderOpen : Folder;

  return (
    <li
      className={cn(
        "overflow-hidden rounded-[20px] border-2 transition-colors",
        taken > 0 ? "border-brand-300" : "border-line",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-3 p-2 pr-3",
          taken > 0 && "bg-brand-50",
        )}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={wordsId}
          onClick={onToggleOpen}
          className="group flex min-w-0 flex-1 items-center gap-3 rounded-[14px] p-1 text-left focus-visible:outline-none focus-visible:shadow-focus"
        >
          <span
            aria-hidden="true"
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-[14px]",
              taken > 0 ? "bg-brand-600 text-white" : "bg-sky-100 text-sky-700",
            )}
          >
            <FolderIcon className="size-5" strokeWidth={2.25} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-bold text-ink">{folder.title}</span>
            <span className="text-sm text-ink-muted tabular-nums">
              {taken > 0
                ? `${taken} з ${total} в уроці`
                : `${total} ${pluralWords(total)}`}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            strokeWidth={2.5}
            className={cn(
              "size-5 shrink-0 text-ink-muted transition-transform group-hover:text-ink",
              isOpen && "rotate-180",
            )}
          />
        </button>
        <button
          type="button"
          onClick={() =>
            isAllTaken ? removeWords(folder.words) : addMissing(folder.words)
          }
          className={cn(
            "shrink-0 rounded-full px-4 py-2 text-sm font-bold focus-visible:outline-none focus-visible:shadow-focus",
            isAllTaken
              ? "text-ink-muted hover:bg-surface-muted"
              : "bg-brand-100 text-brand-800 hover:bg-brand-200",
          )}
        >
          {isAllTaken ? "Прибрати" : "Додати всі"}
          <span className="sr-only">: {folder.title}</span>
        </button>
      </div>
      <div
        id={wordsId}
        hidden={!isOpen}
        className="max-h-[420px] overflow-y-auto border-t-2 border-line p-4"
      >
        <div className="flex flex-col gap-4">
          {kindGroupsOf(folder.words).map((part) => (
            <WordKindGroup
              key={part.kind}
              title={KIND_TITLES[part.kind]}
              words={part.words}
              presentKeys={presentKeys}
              onToggle={(word) =>
                isTaken(word) ? removeWords([word]) : onAdd([word])
              }
              onAddAll={() => addMissing(part.words)}
              onRemoveAll={() => removeWords(part.words)}
            />
          ))}
        </div>
      </div>
    </li>
  );
};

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
