"use client";

import { ChevronDown, Plus, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { MY_FOLDER, UNIT_FOLDER } from "@/components/grammar-folder-tile";
import { GrammarTopicPicker } from "@/components/grammar-topic-picker";
import { findGrammarTemplate } from "@/lib/catalog/grammar-templates";
import { cn } from "@/lib/cn";
import {
  grammarTopicsIn,
  type ChooseItem,
  type GrammarTopic,
  type MistakeItem,
} from "@/lib/grammar-bank";
import { plural } from "@/lib/plural";
import {
  useTeacherState,
  type GrammarBlock as UnitGrammar,
} from "@/lib/teacher-store";

type Explanation = Pick<
  UnitGrammar,
  "title" | "rule" | "examples" | "uses" | "table"
>;

type GrammarBlockProps = {
  titles: string[];
  /** The unit's own topics: they come first in the list, with the teacher's explanation. */
  unitGrammars: UnitGrammar[];
  /** The topic the lesson's own sentences are about, when there are any. */
  ownTitle?: string;
  onChange: (titles: string[]) => void;
};

const sameTitle = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

const topicOf = (title: string): GrammarTopic | undefined =>
  grammarTopicsIn(title)[0];

const explanationOf = (
  title: string,
  unitGrammars: UnitGrammar[],
): Explanation | undefined => {
  const own = unitGrammars.find((block) => sameTitle(block.title, title));
  return own?.rule ? own : findGrammarTemplate(topicOf(title)?.id);
};

/** The lesson's grammar: one closed row per topic, and the whole list behind «Обрати тему». */
export const GrammarBlock = ({
  titles,
  unitGrammars,
  ownTitle,
  onChange,
}: GrammarBlockProps) => {
  const [isPicking, setIsPicking] = useState(false);
  const panelId = useId();
  const { grammarTemplates } = useTeacherState();
  const namedTemplates = grammarTemplates.filter((block) => block.title);

  const isPickerShown = isPicking || titles.length === 0;

  const toggle = (title: string) => {
    setIsPicking(false);
    onChange(
      titles.includes(title)
        ? titles.filter((item) => item !== title)
        : [...titles, title],
    );
  };

  // The lesson keeps its topics in one "A · B" line, so a dot inside a name would split it.
  const addOwn = (name: string) => {
    const title = name.replaceAll("·", "-");
    if (!titles.some((item) => sameTitle(item, title)))
      onChange([...titles, title]);
    setIsPicking(false);
  };

  return (
    <div className="flex flex-col items-start gap-3">
      {titles.length > 0 && (
        <ul className="flex w-full flex-col gap-2">
          {titles.map((title) => (
            <TopicRow
              key={title}
              title={title}
              explanation={explanationOf(title, [
                ...unitGrammars,
                ...namedTemplates,
              ])}
              hasOwnSentences={
                ownTitle !== undefined &&
                (sameTitle(ownTitle, title) ||
                  (topicOf(title) !== undefined &&
                    topicOf(title)?.id === topicOf(ownTitle)?.id))
              }
              onRemove={() => onChange(titles.filter((item) => item !== title))}
            />
          ))}
        </ul>
      )}
      {titles.length > 0 && (
        <button
          type="button"
          aria-expanded={isPicking}
          aria-controls={panelId}
          onClick={() => setIsPicking((prev) => !prev)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Ще тема
        </button>
      )}
      <div id={panelId} hidden={!isPickerShown} className="w-full">
        {isPickerShown && (
          <GrammarTopicPicker
            ownFolders={[
              {
                name: UNIT_FOLDER,
                topics: unitGrammars.map(({ title }) => ({ id: title, title })),
              },
              {
                name: MY_FOLDER,
                topics: namedTemplates.map(({ id, title }) => ({ id, title })),
              },
            ]}
            isPicked={({ title }) => titles.includes(title)}
            onPick={({ title }) => toggle(title)}
            onCreate={addOwn}
          />
        )}
      </div>
    </div>
  );
};

type TopicRowProps = {
  title: string;
  explanation?: Explanation;
  hasOwnSentences: boolean;
  onRemove: () => void;
};

const TopicRow = ({
  title,
  explanation,
  hasOwnSentences,
  onRemove,
}: TopicRowProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const detailsId = useId();
  const topic = topicOf(title);
  const count = topic
    ? topic.choose.length + topic.order.length + topic.mistakes.length
    : 0;
  const isEmpty = !topic && !hasOwnSentences;
  const sentencesNote = hasOwnSentences
    ? "Гратимуть речення цього уроку"
    : topic
      ? `Пояснення і ${count} ${plural(count, "речення", "речення", "речень")} з нашої бази`
      : "Речень ще немає: додайте свої або складіть з ШІ";

  return (
    <li className="overflow-hidden rounded-[20px] border-2 border-line">
      <div className="flex items-center gap-1 p-2">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={detailsId}
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] px-2 py-1 text-left hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span lang="en" className="truncate font-bold text-ink">
              {title}
            </span>
            <span
              className={cn(
                "text-sm",
                isEmpty ? "font-semibold text-gold-800" : "text-ink-muted",
              )}
            >
              {sentencesNote}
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
          aria-label={`Прибрати тему «${title}»`}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </button>
      </div>
      <div id={detailsId} hidden={!isOpen} className="border-t-2 border-line">
        {isOpen && (
          <div className="flex max-h-[480px] flex-col gap-5 overflow-y-auto p-4">
            {explanation ? (
              <ExplanationView explanation={explanation} />
            ) : (
              <p className="text-sm text-ink-muted">Пояснення ще немає</p>
            )}
            {topic && !hasOwnSentences && <BankSentences topic={topic} />}
          </div>
        )}
      </div>
    </li>
  );
};

const ExplanationView = ({ explanation }: { explanation: Explanation }) => (
  <div className="flex flex-col gap-3 rounded-[16px] bg-sky-100 p-4 text-ink">
    <p className="font-bold">{explanation.rule}</p>
    {explanation.uses && explanation.uses.length > 0 && (
      <ul className="flex flex-col gap-1 text-sm">
        {explanation.uses.map((use) => (
          <li key={use.label}>
            <b>{use.label}:</b> <span lang="en">{use.example}</span>
          </li>
        ))}
      </ul>
    )}
    {explanation.table && (
      <div className="overflow-x-auto rounded-[12px] bg-surface-card">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {explanation.table.columns.map((column, index) => (
                <th key={index} className="px-3 py-2 font-bold text-ink-brand">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {explanation.table.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t-2 border-line">
                {row.map((cell, index) => (
                  <td key={index} className="px-3 py-2">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const BankSentences = ({ topic }: { topic: GrammarTopic }) => (
  <>
    <SentenceList title="Обери форму">
      {topic.choose.map((item) => (
        <li key={item.sentence}>
          <ChosenForm item={item} />
        </li>
      ))}
    </SentenceList>
    <SentenceList title="Збери речення">
      {topic.order.map((sentence) => (
        <li key={sentence}>{sentence}</li>
      ))}
    </SentenceList>
    <SentenceList title="Знайди помилку">
      {topic.mistakes.map((item) => (
        <li key={item.sentence}>
          <FixedMistake item={item} />
        </li>
      ))}
    </SentenceList>
  </>
);

type SentenceListProps = { title: string; children: ReactNode[] };

const SentenceList = ({ title, children }: SentenceListProps) =>
  children.length > 0 && (
    <div>
      <p className="mb-1 text-sm font-bold text-ink-brand">{title}</p>
      <ul lang="en" className="flex flex-col gap-1 text-ink">
        {children}
      </ul>
    </div>
  );

const ChosenForm = ({ item }: { item: ChooseItem }) => {
  const [before, after] = item.sentence.split("___");
  return (
    <>
      {before}
      <b className="text-ink-success">{item.answer}</b>
      {after}
      <span className="text-ink-subtle"> ({item.wrong.join(", ")})</span>
    </>
  );
};

const FixedMistake = ({ item }: { item: MistakeItem }) =>
  item.sentence.split(" ").map((word, index) => (
    <span key={index}>
      {index === item.wrongIndex ? (
        <>
          <s className="text-ink-danger">{word}</s>{" "}
          <b className="text-ink-success">{item.fix}</b>{" "}
        </>
      ) : (
        `${word} `
      )}
    </span>
  ));
