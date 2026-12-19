"use client";

import { Check, Plus, Search, X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import {
  GrammarFolderTile,
  SEARCH_TILE,
} from "@/components/grammar-folder-tile";
import { TextInput } from "@/components/ui/field";
import {
  GRAMMAR_GROUPS,
  GRAMMAR_TEMPLATES,
  type GrammarTemplate,
} from "@/lib/catalog/grammar-templates";
import { cn } from "@/lib/cn";
import { findGrammarTopic } from "@/lib/grammar-bank";

export type TopicOption = { id: string; title: string };
export type TopicFolder = { name: string; topics: TopicOption[] };

const READY_TOPICS = GRAMMAR_TEMPLATES.filter(({ id }) => id !== "custom");
const READY_FOLDERS: TopicFolder[] = GRAMMAR_GROUPS.map((name) => ({
  name,
  topics: READY_TOPICS.filter((template) => template.group === name),
}));

/** Endings change in Ukrainian («минулий», «минуле»), so only the start of a word is compared. */
const STEM_LENGTH = 5;

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const searchTextOf = ({
  title,
  group,
  rule,
  uses,
  signalWords,
}: GrammarTemplate) =>
  [title, group, rule, ...uses.map((use) => use.label), ...signalWords].join(
    " ",
  );

const hasAllWords = (text: string, query: string) => {
  const textWords = wordsOf(text);
  return wordsOf(query).every((word) =>
    textWords.some((item) => item.startsWith(word.slice(0, STEM_LENGTH))),
  );
};

/** Lower is better. Textbooks name topics their own way ("was were", "a/an"), so the bank's matcher helps too. */
const rankOf = (topic: TopicOption, query: string) => {
  if (topic.title.toLowerCase().includes(query)) return 0;
  if (findGrammarTopic(topic.id)?.match.test(query)) return 1;
  if (hasAllWords(topic.title, query)) return 2;
  const template = READY_TOPICS.find(({ id }) => id === topic.id);
  return template && hasAllWords(searchTextOf(template), query) ? 3 : null;
};

const findTopics = (folders: TopicFolder[], query: string) => {
  const byTitle = new Map(
    folders
      .flatMap((folder) => folder.topics)
      .toReversed()
      .map((topic) => [topic.title.toLowerCase(), topic]),
  );
  return [...byTitle.values()]
    .toReversed()
    .map((topic) => ({ topic, rank: rankOf(topic, query) }))
    .filter(
      (item): item is { topic: TopicOption; rank: number } =>
        item.rank !== null,
    )
    .toSorted((a, b) => a.rank - b.rank)
    .map(({ topic }) => topic);
};

type GrammarTopicPickerProps = {
  /** Folders of this place («У цьому юніті», «Мої»); they come before the ready topics. */
  ownFolders?: TopicFolder[];
  isPicked: (topic: TopicOption) => boolean;
  onPick: (topic: TopicOption) => void;
  /** Adds a topic that is not in the list, named after the search. */
  onCreate: (title: string) => void;
  /** The name can be typed later, in the topic's own fields. */
  canCreateUnnamed?: boolean;
  /** Lets the teacher delete topics of the folder with this name. */
  deletable?: { folder: string; onDelete: (topic: TopicOption) => void };
};

/** One way to choose a grammar topic everywhere: small folders, and the topics of the open one below. */
export const GrammarTopicPicker = ({
  ownFolders = [],
  isPicked,
  onPick,
  onCreate,
  canCreateUnnamed = false,
  deletable,
}: GrammarTopicPickerProps) => {
  const searchId = useId();
  const panelId = useId();
  const [query, setQuery] = useState("");
  const [openName, setOpenName] = useState<string | null>(null);
  const folders = [...ownFolders, ...READY_FOLDERS].filter(
    (folder) => folder.topics.length > 0,
  );
  const isSearching = openName === SEARCH_TILE;
  const openFolder = folders.find((folder) => folder.name === openName);
  const needle = isSearching ? query.trim().toLowerCase() : "";
  const topics = needle
    ? findTopics(folders, needle)
    : (openFolder?.topics ?? []);
  const canDelete = openName === deletable?.folder;
  const newTitle = needle ? query.trim() : "";
  const toggleOpen = (name: string) =>
    setOpenName((prev) => (prev === name ? null : name));

  // Enter would submit the lesson form; here it takes the first topic found.
  const pickFirst = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const first = topics[0];
    if (needle && first && !isPicked(first)) onPick(first);
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <div role="group" aria-label="Папки" className="flex flex-wrap gap-2">
        {folders.map((folder) => (
          <GrammarFolderTile
            key={folder.name}
            name={folder.name}
            count={folder.topics.length}
            isOpen={folder.name === openName}
            controls={panelId}
            onToggle={() => toggleOpen(folder.name)}
          />
        ))}
        <GrammarFolderTile
          name={SEARCH_TILE}
          isOpen={isSearching}
          controls={panelId}
          onToggle={() => toggleOpen(SEARCH_TILE)}
        />
      </div>
      <div
        id={panelId}
        hidden={openName === null}
        className="rounded-[20px] border-2 border-line p-4"
      >
        {isSearching && (
          <div className="max-w-md">
            <label htmlFor={searchId} className="sr-only">
              Знайти тему
            </label>
            <TextInput
              id={searchId}
              icon={Search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={pickFirst}
              placeholder="Past Simple, some any…"
              autoComplete="off"
              autoFocus
            />
          </div>
        )}
        {topics.length > 0 && (
          <ul
            aria-label={openFolder?.name ?? "Знайдені теми"}
            className={cn("flex flex-wrap gap-2", isSearching && "mt-3")}
          >
            {topics.map((topic) => (
              <li key={topic.id} className="flex items-center gap-1">
                <TopicButton
                  topic={topic}
                  isPicked={isPicked(topic)}
                  onPick={() => onPick(topic)}
                />
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => deletable?.onDelete(topic)}
                    aria-label={`Видалити «${topic.title}» з моїх`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <X
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2.5}
                    />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {needle && topics.length === 0 && (
          <p role="status" className="mt-3 text-sm text-ink-muted">
            Такої теми ще немає
          </p>
        )}
        {(newTitle || canCreateUnnamed) && (
          <button
            type="button"
            onClick={() => onCreate(newTitle)}
            className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-left text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
          >
            <Plus
              aria-hidden="true"
              className="size-4 shrink-0"
              strokeWidth={2.5}
            />
            {newTitle ? `Своя тема «${newTitle}»` : "Своя тема"}
          </button>
        )}
      </div>
    </div>
  );
};

type TopicButtonProps = {
  topic: TopicOption;
  isPicked: boolean;
  onPick: () => void;
};

const TopicButton = ({ topic, isPicked, onPick }: TopicButtonProps) => (
  <button
    type="button"
    lang="en"
    aria-pressed={isPicked}
    onClick={onPick}
    className={cn(
      "flex min-h-10 items-center gap-2 rounded-full border-2 px-4 py-1.5 text-left text-sm font-bold focus-visible:outline-none focus-visible:shadow-focus",
      isPicked
        ? "border-brand-600 bg-brand-600 text-white"
        : "border-line bg-surface-card text-ink hover:border-brand-500",
    )}
  >
    {topic.title}
    {isPicked && (
      <Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={3} />
    )}
  </button>
);
