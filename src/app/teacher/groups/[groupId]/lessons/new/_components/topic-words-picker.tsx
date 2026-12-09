"use client";

import { ChevronDown, Layers, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/plural";
import { useTeacherState } from "@/lib/teacher-store";
import { groupDictionary } from "@/lib/group-dictionary";
import { groupLessonWords, termKey } from "@/lib/word-groups";
import { parseLessonWords, type LessonWord } from "@/lib/word-progress";

type TopicWordsPickerProps = {
  groupId: string;
  /** The lesson being edited: its own topics aren't offered back. */
  excludeLessonId?: string;
  /** Terms already in the form, in termKey form. */
  presentKeys: Set<string>;
  /** Adds the words to the form and into a topic with this title. */
  onAdd: (title: string, words: LessonWord[]) => void;
};

type Topic = { key: string; lessonTitle: string; title: string; words: LessonWord[] };

const pluralWords = (count: number) => plural(count, "слово", "слова", "слів");

/** Shown above the lessons' topics: the folders of the group's «Словник». */
const DICTIONARY_TITLE = "Словник";

/**
 * The folders of the group's dictionary first, then every topic of the group's other lessons;
 * a lesson without topics is one topic of all its words.
 */
const useGroupTopics = (groupId: string, excludeLessonId?: string): Topic[] => {
  const state = useTeacherState();
  const { lessons } = state;
  const group = state.groups.find((item) => item.id === groupId);
  const folders: Topic[] = group
    ? groupDictionary(state, group)
        .dictionary.folders.filter((folder) => folder.words.length > 0)
        .map((folder) => ({
          key: `dictionary:${folder.id}`,
          lessonTitle: DICTIONARY_TITLE,
          title: folder.title,
          words: folder.words,
        }))
    : [];
  const lessonTopics = lessons
    .filter((lesson) => lesson.groupId === groupId && lesson.id !== excludeLessonId)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((lesson) => {
      const groups = groupLessonWords(lesson);
      const topics =
        groups.length > 0
          ? groups.map((group) => ({ id: group.id, title: group.title, words: group.words }))
          : [{ id: "all", title: lesson.topic, words: parseLessonWords(lesson) }];
      return topics
        .filter((topic) => topic.words.length > 0)
        .map((topic) => ({
          key: `${lesson.id}:${topic.id}`,
          lessonTitle: lesson.topic,
          title: topic.title,
          words: topic.words,
        }));
    });
  return [...folders, ...lessonTopics];
};

/**
 * "Додати слова з тем": topics the teacher already made in this group's lessons,
 * added whole or word by word. The words keep their topic in the new lesson.
 */
export const TopicWordsPicker = ({ groupId, excludeLessonId, presentKeys, onAdd }: TopicWordsPickerProps) => {
  const topics = useGroupTopics(groupId, excludeLessonId);
  if (topics.length === 0) return null;
  const lessonTitles = [...new Set(topics.map((topic) => topic.lessonTitle))];

  return (
    <details className="group rounded-[20px] border-2 border-line bg-surface-card">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-[18px] px-4 py-3 font-bold text-ink focus-visible:outline-none focus-visible:shadow-focus [&::-webkit-details-marker]:hidden">
        <Layers aria-hidden="true" className="size-5 text-brand-700" strokeWidth={2.25} />
        Додати слова з тем
        <span className="font-semibold text-ink-muted">
          · {topics.length} {plural(topics.length, "тема", "теми", "тем")}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="ml-auto size-5 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
          strokeWidth={2.5}
        />
      </summary>
      <div className="flex flex-col gap-4 px-4 pb-4">
        <p className="text-sm text-ink-muted">
          Папки зі «Словника» групи й теми з її уроків. Додайте всю тему або лише кілька слів: вони стануть
          темою цього уроку з тією ж назвою.
        </p>
        {lessonTitles.map((lessonTitle) => (
          <div key={lessonTitle} className="flex flex-col gap-2">
            <h4 className="text-xs font-bold tracking-wide text-ink-muted uppercase">{lessonTitle}</h4>
            <ul className="flex flex-col gap-2">
              {topics
                .filter((topic) => topic.lessonTitle === lessonTitle)
                .map((topic) => (
                  <TopicRow key={topic.key} topic={topic} presentKeys={presentKeys} onAdd={onAdd} />
                ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
};

type TopicRowProps = {
  topic: Topic;
  presentKeys: Set<string>;
  onAdd: TopicWordsPickerProps["onAdd"];
};

const TopicRow = ({ topic, presentKeys, onAdd }: TopicRowProps) => {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const added = topic.words.filter((word) => presentKeys.has(termKey(word.term))).length;
  const listId = `topic-words-${topic.key.replace(/[^a-z0-9-]/gi, "-")}`;
  const pickedWords = topic.words.filter((word) => picked.includes(word.term));

  return (
    <li className="rounded-[16px] bg-surface-muted p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 font-display font-bold text-ink">
          {topic.title}{" "}
          <span className="text-sm font-semibold text-ink-muted tabular-nums">
            · {topic.words.length} {pluralWords(topic.words.length)}
            {added > 0 && ` · ${added} уже в уроці`}
          </span>
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
          className="rounded-full px-3 py-1.5 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
        >
          {open ? "Сховати слова" : "Вибрати слова"}
        </button>
        <Button
          variant="secondary"
          className="px-3 py-1.5 text-sm"
          disabled={added === topic.words.length}
          onClick={() => onAdd(topic.title, topic.words)}
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          {added === topic.words.length ? "Уже в уроці" : "Уся тема"}
        </Button>
      </div>
      {open && (
        <div id={listId} className="mt-3 flex flex-col gap-3">
          <ul className="flex flex-wrap gap-2" aria-label={`Слова теми «${topic.title}»`}>
            {topic.words.map((word) => {
              const pressed = picked.includes(word.term);
              const inLesson = presentKeys.has(termKey(word.term));
              return (
                <li key={word.term}>
                  <button
                    type="button"
                    lang="en"
                    aria-pressed={pressed}
                    onClick={() =>
                      setPicked((prev) =>
                        prev.includes(word.term) ? prev.filter((term) => term !== word.term) : [...prev, word.term],
                      )
                    }
                    className={cn(
                      "rounded-full border-2 border-b-4 px-3 py-1 text-sm font-bold focus-visible:outline-none focus-visible:shadow-focus",
                      pressed
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-brand-200 bg-surface-card text-ink hover:border-brand-300",
                    )}
                  >
                    {inLesson && !pressed && (
                      <span aria-hidden="true" className="mr-1 text-ink-brand">
                        ✓
                      </span>
                    )}
                    {word.term}
                    {inLesson && <span className="sr-only"> (уже в уроці)</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          <Button
            className="self-start px-4 py-1.5 text-sm"
            disabled={pickedWords.length === 0}
            onClick={() => {
              onAdd(topic.title, pickedWords);
              setPicked([]);
            }}
          >
            Додати вибрані ({pickedWords.length})
          </Button>
        </div>
      )}
    </li>
  );
};
