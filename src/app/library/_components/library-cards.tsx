"use client";

import {
  Backpack,
  BookA,
  ChevronDown,
  Plus,
  Presentation,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { PageImage } from "@/components/worksheet-sheet";
import { cn } from "@/lib/cn";
import type { GrammarTemplate } from "@/lib/catalog/grammar-templates";
import { addFolder, giveWordsToKids, groupDictionary, lessonFolderTitle } from "@/lib/group-dictionary";
import { ALL_LESSON_WORDS_TITLE } from "./library-items";
import { plural } from "@/lib/plural";
import {
  saveDictionary,
  useTeacherState,
  type DictionaryWord,
  type LessonKind,
} from "@/lib/teacher-store";
import { WORKSHEET_QUERY, WORKSHEET_SECTIONS, type Worksheet } from "@/lib/worksheets";

const CARD = "flex flex-col overflow-hidden rounded-card border-2 border-line bg-surface-card";
const SMALL_BUTTON = "flex-1 px-3 py-2 text-sm whitespace-nowrap";

const wordsLabel = (count: number) => `${count} ${plural(count, "слово", "слова", "слів")}`;

const Cover = ({ src, tone }: { src?: string; tone: string }) => (
  <div className={cn("relative aspect-[4/3] overflow-hidden border-b-2 border-line", tone)}>
    {src && (
      // eslint-disable-next-line @next/next/no-img-element -- our own cover picture
      <img src={src} alt="" className="size-full object-cover" />
    )}
  </div>
);

const CardText = ({ title, meta }: { title: string; meta: string }) => (
  <div className="px-4 pt-3">
    <p className="font-display text-lg leading-tight font-bold text-ink">{title}</p>
    <p className="mt-1 text-sm text-ink-muted">{meta}</p>
  </div>
);

/** A ready lesson: shown to the class at once, or copied into the chosen group to change it there. */
export const ReadyLessonCard = ({
  title,
  cover,
  readyId,
  wordCount,
  grammar,
  groupId,
}: {
  title: string;
  cover?: string;
  readyId: string;
  wordCount: number;
  grammar?: string;
  groupId?: string;
}) => (
  <li className={CARD}>
    <Cover src={cover} tone="bg-sky-100" />
    <CardText
      title={title}
      meta={["Готовий урок", wordsLabel(wordCount), grammar].filter(Boolean).join(" · ")}
    />
    <div className="mt-auto flex flex-col gap-2 p-3">
      <ButtonLink
        href={`/present/ready/${readyId}${groupId ? `?group=${groupId}` : ""}`}
        className="w-full px-3 py-2 text-sm"
      >
        <Presentation aria-hidden="true" className="size-4" strokeWidth={2.5} />
        Показати на уроці
      </ButtonLink>
      {groupId && (
        <ButtonLink
          href={`/teacher/groups/${groupId}/lessons/new?ready=${readyId}`}
          variant="secondary"
          className="w-full px-3 py-2 text-sm"
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Додати в групу і змінити
        </ButtonLink>
      )}
    </div>
  </li>
);

/** A set of words: goes into the chosen group's dictionary as a new folder. */
export const WordSetCard = ({
  title,
  lessonTitle,
  words,
  groupId,
  onMessage,
}: {
  title: string;
  lessonTitle: string;
  words: DictionaryWord[];
  groupId?: string;
  onMessage: (message: string) => void;
}) => {
  const state = useTeacherState();
  const group = state.groups.find((item) => item.id === groupId);

  const addToGroup = () => {
    if (!group) return;
    const { dictionary } = groupDictionary(state, group);
    const lessonName = lessonFolderTitle(lessonTitle);
    const updated =
      title === ALL_LESSON_WORDS_TITLE
        ? giveWordsToKids(dictionary, lessonName, words)
        : addFolder(dictionary, `${lessonName}: ${title}`, words).dictionary;
    saveDictionary(group.id, updated);
    onMessage(
      title === ALL_LESSON_WORDS_TITLE
        ? `«${lessonName}» задано вчити: діти групи «${group.name}» бачать ці слова в «Мій словник»`
        : `Слова додано в словник групи «${group.name}»`,
    );
  };

  return (
    <li className={CARD}>
      <div className="flex min-h-28 flex-wrap content-start gap-1.5 border-b-2 border-line bg-lime-100 p-4">
        {words.slice(0, 7).map((word) => (
          <span
            key={word.term}
            className="rounded-full bg-surface-card px-2.5 py-1 text-sm font-semibold text-ink"
          >
            {word.term}
          </span>
        ))}
        {words.length > 7 && (
          <span className="px-1 py-1 text-sm font-semibold text-lime-700">
            +{words.length - 7}
          </span>
        )}
      </div>
      <CardText
        title={title}
        meta={["Словник", lessonTitle, wordsLabel(words.length)].join(" · ")}
      />
      <div className="mt-auto p-3">
        {group && (
          <Button variant="secondary" onClick={addToGroup} className="w-full px-3 py-2 text-sm">
            <BookA aria-hidden="true" className="size-4" />
            У словник групи
          </Button>
        )}
      </div>
    </li>
  );
};

/** A grammar topic: the rule at a glance; the table and examples open below. */
export const GrammarCard = ({ template }: { template: GrammarTemplate }) => {
  const [open, setOpen] = useState(false);
  return (
    <li className={cn(CARD, "bg-brand-50")}>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="brand">{template.group}</Badge>
          <Sparkles aria-hidden="true" className="size-5 text-brand-400" />
        </div>
        <p className="font-display text-xl leading-tight font-bold text-ink">{template.title}</p>
        <p className={cn("text-sm text-ink-muted", !open && "line-clamp-3")}>{template.rule}</p>
        {template.signalWords.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {template.signalWords.slice(0, open ? undefined : 4).map((word) => (
              <span
                key={word}
                className="rounded-full border-2 border-brand-200 bg-surface-card px-2.5 py-0.5 text-xs font-bold text-brand-800"
              >
                {word}
              </span>
            ))}
          </div>
        )}
        {open && template.table && (
          <table className="w-full border-collapse overflow-hidden rounded-xl bg-surface-card text-sm">
            <thead>
              <tr>
                {template.table.columns.map((column, index) => (
                  <th key={index} className="border border-line px-2 py-1 text-left font-bold text-ink">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {template.table.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="border border-line px-2 py-1 text-ink">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {open && template.examples.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm text-ink">
            {template.examples.map((example) => (
              <li key={example}>• {example}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-auto p-3 pt-0">
        <Button
          variant="secondary"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="w-full px-3 py-2 text-sm"
        >
          {open ? "Згорнути" : "Пояснення і таблиця"}
          <ChevronDown
            aria-hidden="true"
            className={cn("size-4 transition-transform", open && "rotate-180")}
          />
        </Button>
      </div>
    </li>
  );
};

/** A ready worksheet: into a lesson or as homework for the chosen group. */
export const WorksheetCard = ({ sheet, groupId }: { sheet: Worksheet; groupId?: string }) => {
  const first = sheet.pages[0];
  const lessonHref = (kind: LessonKind) =>
    `/teacher/groups/${groupId}/lessons/new?kind=${kind}&${WORKSHEET_QUERY}=${sheet.id}`;
  return (
    <li className={CARD}>
      <Link
        href={`/teacher/worksheets/${sheet.id}`}
        className="group flex flex-col focus-visible:outline-none focus-visible:shadow-focus"
      >
        <div className="relative aspect-[4/3] overflow-hidden border-b-2 border-line bg-surface-muted">
          {first && (
            <div
              className="absolute inset-x-0 top-0"
              style={{ aspectRatio: `${first.width} / ${first.height}` }}
            >
              <PageImage page={first} alt="" />
            </div>
          )}
        </div>
        <CardText
          title={sheet.title}
          meta={[
            "Воркшит",
            sheet.section && WORKSHEET_SECTIONS[sheet.section],
            sheet.level,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
      </Link>
      <div className="mt-auto flex items-center gap-2 p-3">
        {groupId && (
          <>
            <ButtonLink href={lessonHref("lesson")} variant="secondary" className={SMALL_BUTTON}>
              <Presentation aria-hidden="true" className="size-4" />
              На урок
            </ButtonLink>
            <ButtonLink href={lessonHref("homework")} variant="secondary" className={SMALL_BUTTON}>
              <Backpack aria-hidden="true" className="size-4" />
              Додому
            </ButtonLink>
          </>
        )}
      </div>
    </li>
  );
};
