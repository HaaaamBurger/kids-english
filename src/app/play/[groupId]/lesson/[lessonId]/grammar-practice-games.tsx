"use client";

import { Check, Lightbulb, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { findGrammarTemplate, type GrammarTemplate } from "@/lib/catalog/grammar-templates";
import { cn } from "@/lib/cn";
import {
  sentenceWords,
  type ChooseItem,
  type GrammarTopic,
  type LessonGrammarPractice,
} from "@/lib/grammar-bank";
import type { GameResult } from "@/lib/teacher-store";
import { matchesAnswer } from "@/lib/video-quiz";
import { GAME_BUTTON_LIME, GAME_BUTTON_PRIMARY } from "../../../_ui";
import { Hud, KubikSays, RIGHT_PRAISE, SkipButton } from "./games";
import { ChooseFormGame, GapSentence, pickItems, WordOrderGame } from "./grammar-games";

type Finish = (result: Omit<GameResult, "gameId">) => void;
type GrammarGameProps = { topics: GrammarTopic[]; rounds: number; onFinish: Finish };

/**
 * Rounds the child leaves with «Далі»: after a mistake there is time to read the right answer.
 * Only a right answer moves on by Enter at once.
 */
const useReadableRounds = (total: number, onFinish: Finish) => {
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);

  const settle = (isRight: boolean, topicTitle: string) => {
    setVerdict(isRight ? "right" : "wrong");
    setStreak(isRight ? streak + 1 : 0);
    if (isRight) setRight(right + 1);
    else if (!missed.includes(topicTitle)) setMissed([...missed, topicTitle]);
  };

  const goOn = () => {
    if (index + 1 >= total) {
      onFinish({ correct: right, total, mistakes: missed });
      return;
    }
    setVerdict(null);
    setIndex(index + 1);
  };

  return { index, right, streak, verdict, settle, goOn };
};

/* ───────────── «Впиши форму» ───────────── */

const MIN_STEM = 3;

/** "reads" among "is reading" and "are reading" stands for "read". */
const dropEndingS = (word: string, options: string[]) => {
  const bare = word.replace(/s$/, "");
  const isBareEverywhere = options.every((option) => option.toLowerCase().includes(bare.toLowerCase()));
  return bare.length >= MIN_STEM && isBareEverywhere ? bare : word;
};

/**
 * What to put in the gap, as in a workbook: (drink) when every option is a form of one word,
 * else all the options to choose from: (am / is / are).
 */
const clueFor = ({ answer, wrong }: ChooseItem) => {
  const options = [answer, ...wrong];
  const shortest = options.toSorted((a, b) => a.length - b.length)[0] ?? answer;
  const base = dropEndingS(shortest, options);
  const stem = base.slice(0, Math.max(MIN_STEM, base.length - 1)).toLowerCase();
  const isOneWord =
    !base.endsWith("ing") &&
    options.every((option) => option.toLowerCase().includes(stem) && !/n't|\bnot\b/i.test(option));

  return isOneWord ? base : options.toSorted((a, b) => a.localeCompare(b)).join(" / ");
};

export const TypeFormGame = ({ topics, rounds, onFinish }: GrammarGameProps) => {
  const [rows] = useState(() => pickItems(topics, (topic) => topic.choose, rounds));
  const { index, right, streak, verdict, settle, goOn } = useReadableRounds(rows.length, onFinish);
  const row = rows[index];
  if (!row) return null;

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud current={index + 1} total={rows.length} stars={right} streak={streak} />
      <KubikSays mood={!verdict ? "idle" : verdict === "right" ? "happy" : "oops"}>
        <p className="text-lg font-bold text-ink-muted">
          Впиши правильну форму: <span lang="en">({clueFor(row.item)})</span>
        </p>
        <GapSentence item={row.item} filled={verdict ? row.item.answer : null} />
      </KubikSays>
      <AnswerLine
        key={index}
        verdict={verdict}
        rightAnswer={row.item.answer}
        praise={RIGHT_PRAISE[index % RIGHT_PRAISE.length] ?? "Так!"}
        onAnswer={(typed) => settle(matchesAnswer(typed, row.item.answer), row.topic.title)}
        onNext={goOn}
      />
    </div>
  );
};

type AnswerLineProps = {
  verdict: "right" | "wrong" | null;
  rightAnswer: string;
  praise: string;
  onAnswer: (typed: string) => void;
  onNext: () => void;
};

const AnswerLine = ({ verdict, rightAnswer, praise, onAnswer, onNext }: AnswerLineProps) => {
  const [typed, setTyped] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (typed.trim()) onAnswer(typed);
  };

  if (verdict)
    return <VerdictLine isRight={verdict === "right"} praise={praise} rightAnswer={rightAnswer} onNext={onNext} />;

  return (
    <form onSubmit={submit} className="flex w-full max-w-2xl flex-wrap items-center justify-center gap-3">
      <input
        lang="en"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Твоя відповідь"
        className="w-full sm:w-72 rounded-[18px] border-[3px] border-b-[7px] border-brand-300 bg-surface-card px-5 py-3 text-center font-display text-2xl font-bold text-ink focus:border-brand-600 focus:outline-none focus-visible:shadow-focus"
      />
      <button
        type="submit"
        disabled={!typed.trim()}
        className={cn(GAME_BUTTON_PRIMARY, "px-6 py-3 text-xl disabled:opacity-40")}
      >
        <Check aria-hidden="true" className="size-6" strokeWidth={3} />
        Готово
      </button>
      <SkipButton onClick={() => onAnswer("")} />
    </form>
  );
};

type VerdictLineProps = { isRight: boolean; praise: string; rightAnswer: string; onNext: () => void };

const VerdictLine = ({ isRight, praise, rightAnswer, onNext }: VerdictLineProps) => (
  <div className="flex w-full max-w-2xl flex-wrap items-center justify-between gap-4">
    <p role="status" className="font-display text-2xl font-bold text-ink">
      {isRight ? (
        praise
      ) : (
        <>
          Правильно:{" "}
          <span lang="en" className="rounded-[10px] bg-lime-300 px-2">
            {rightAnswer}
          </span>
        </>
      )}
    </p>
    <button type="button" onClick={onNext} autoFocus className={cn(GAME_BUTTON_LIME, "px-8 py-3 text-xl")}>
      Далі
    </button>
  </div>
);

/* ───────────── «Виправ речення» ───────────── */

export const FixSentenceGame = ({ topics, rounds, onFinish }: GrammarGameProps) => {
  const [rows] = useState(() => pickItems(topics, (topic) => topic.mistakes, rounds));
  const { index, right, streak, verdict, settle, goOn } = useReadableRounds(rows.length, onFinish);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const row = rows[index];
  if (!row) return null;

  const words = sentenceWords(row.item.sentence);
  const wrongWord = words[row.item.wrongIndex] ?? "";
  // The fix is a word without its full stop: "now." → "now" + ".".
  const ending = wrongWord.match(/[.,!?]+$/)?.[0] ?? "";
  const isFound = pickedIndex === row.item.wrongIndex;

  const pickWord = (wordIndex: number) => {
    setPickedIndex(wordIndex);
    if (wordIndex !== row.item.wrongIndex) settle(false, row.topic.title);
  };

  const next = () => {
    setPickedIndex(null);
    goOn();
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud current={index + 1} total={rows.length} stars={right} streak={streak} />
      <KubikSays mood={!verdict ? "idle" : verdict === "right" ? "happy" : "oops"}>
        <p className="font-display text-2xl font-bold text-ink">
          {isFound && !verdict ? "Є! А як правильно?" : "Знайди слово з помилкою"}
        </p>
      </KubikSays>
      <div className="flex flex-wrap justify-center gap-2">
        {words.map((word, wordIndex) => {
          const isWrongWord = wordIndex === row.item.wrongIndex;
          return (
            <button
              key={wordIndex}
              type="button"
              lang="en"
              disabled={pickedIndex !== null || verdict !== null}
              onClick={() => pickWord(wordIndex)}
              className={cn(
                "rounded-[16px] border-[3px] border-b-[7px] px-4 py-2 font-display text-3xl font-bold text-ink transition-transform focus-visible:outline-none focus-visible:shadow-focus enabled:hover:-translate-y-0.5",
                verdict && isWrongWord
                  ? "border-lime-700/50 bg-lime-300"
                  : isWrongWord && isFound
                    ? "border-pink-700/50 bg-pink-100 line-through"
                    : wordIndex === pickedIndex
                      ? "border-ink/20 bg-surface-muted text-ink-muted"
                      : "border-sky-700/40 bg-sky-100",
              )}
            >
              {verdict && isWrongWord ? `${row.item.fix.replace(/[.,!?]+$/, "")}${ending}` : word}
            </button>
          );
        })}
      </div>
      {isFound || verdict ? (
        <AnswerLine
          key={index}
          verdict={verdict}
          rightAnswer={row.item.fix}
          praise={RIGHT_PRAISE[index % RIGHT_PRAISE.length] ?? "Так!"}
          onAnswer={(typed) => settle(matchesAnswer(typed, row.item.fix), row.topic.title)}
          onNext={next}
        />
      ) : (
        <SkipButton onClick={() => settle(false, row.topic.title)} />
      )}
    </div>
  );
};

/* ───────────── «Граматична стежка» ───────────── */

type StageId = "rule" | "choose" | "type" | "fix" | "build";

const STAGES: { id: StageId; title: string; emoji: string; rounds: number }[] = [
  { id: "rule", title: "Правило", emoji: "💡", rounds: 0 },
  { id: "choose", title: "Обери", emoji: "👆", rounds: 4 },
  { id: "type", title: "Впиши", emoji: "✏️", rounds: 3 },
  { id: "fix", title: "Виправ", emoji: "🔧", rounds: 2 },
  { id: "build", title: "Збери", emoji: "🧱", rounds: 2 },
];

type Rule = Pick<GrammarTemplate, "title" | "rule" | "examples"> &
  Partial<Pick<GrammarTemplate, "signalWords" | "table">>;

const rulesFor = (topics: GrammarTopic[], practice?: LessonGrammarPractice): Rule[] =>
  topics.flatMap((topic) => {
    const own = practice?.rule && practice.title === topic.title ? practice : undefined;
    if (own?.rule) return [{ title: own.title, rule: own.rule, examples: own.examples ?? [] }];
    const template = findGrammarTemplate(topic.id);
    return template ? [template] : [];
  });

const hasItemsFor = (stage: StageId, topics: GrammarTopic[], rules: Rule[]) => {
  if (stage === "rule") return rules.length > 0;
  if (stage === "fix") return topics.some((topic) => topic.mistakes.length > 0);
  if (stage === "build") return topics.some((topic) => topic.order.length > 0);
  return topics.some((topic) => topic.choose.length > 0);
};

type GrammarPathGameProps = {
  topics: GrammarTopic[];
  practice?: LessonGrammarPractice;
  onFinish: Finish;
};

/** A small lesson: the rule first, then the same grammar from easy (choose) to hard (build). */
export const GrammarPathGame = ({ topics, practice, onFinish }: GrammarPathGameProps) => {
  const rules = rulesFor(topics, practice);
  const stages = STAGES.filter((stage) => hasItemsFor(stage.id, topics, rules));
  const [stageIndex, setStageIndex] = useState(0);
  const [results, setResults] = useState<Omit<GameResult, "gameId">[]>([]);
  const stage = stages[stageIndex];
  if (!stage) return null;

  const finishStage = (result?: Omit<GameResult, "gameId">) => {
    const done = result ? [...results, result] : results;
    if (stageIndex + 1 < stages.length) {
      setResults(done);
      setStageIndex(stageIndex + 1);
      return;
    }
    onFinish({
      correct: done.reduce((sum, item) => sum + item.correct, 0),
      total: done.reduce((sum, item) => sum + item.total, 0),
      mistakes: [...new Set(done.flatMap((item) => item.mistakes))],
    });
  };
  const game = { topics, rounds: stage.rounds, onFinish: finishStage };

  return (
    <div className="flex flex-col items-center gap-6">
      <StagePath stages={stages} current={stageIndex} />
      {stage.id === "rule" && <RuleCards rules={rules} onNext={() => finishStage()} />}
      {stage.id === "choose" && <ChooseFormGame {...game} />}
      {stage.id === "type" && <TypeFormGame {...game} />}
      {stage.id === "fix" && <FixSentenceGame {...game} />}
      {stage.id === "build" && <WordOrderGame {...game} />}
      {stage.id !== "rule" && rules.length > 0 && <RuleReminder rules={rules} />}
    </div>
  );
};

const StagePath = ({ stages, current }: { stages: typeof STAGES; current: number }) => (
  <ol className="flex flex-wrap justify-center gap-1.5 sm:gap-2" aria-label="Кроки стежки">
    {stages.map((stage, index) => (
      <li
        key={stage.id}
        aria-current={index === current ? "step" : undefined}
        className={cn(
          "flex items-center gap-2 rounded-full border-[3px] px-2.5 py-1 font-display text-lg font-bold sm:px-4 sm:py-1.5",
          index === current
            ? "border-brand-900 bg-brand-600 text-white"
            : index < current
              ? "border-lime-700/40 bg-lime-300 text-ink"
              : "border-ink/10 bg-surface-muted text-ink-muted",
        )}
      >
        <span aria-hidden="true">{index < current ? "✓" : stage.emoji}</span>
        <span className={cn(index !== current && "sr-only sm:not-sr-only")}>{stage.title}</span>
      </li>
    ))}
  </ol>
);

const RuleCards = ({ rules, onNext }: { rules: Rule[]; onNext: () => void }) => (
  <div className="flex w-full max-w-3xl flex-col items-center gap-5">
    {rules.map((rule) => (
      <RuleCard key={rule.title} rule={rule} />
    ))}
    <button type="button" onClick={onNext} className={cn(GAME_BUTTON_PRIMARY, "px-10 py-4 text-2xl")}>
      Зрозуміло, тренуємось!
    </button>
  </div>
);

const RuleCard = ({ rule }: { rule: Rule }) => (
  <article className="flex w-full flex-col gap-4 rounded-[28px] border-[3px] border-b-8 border-gold-700/30 bg-gold-100 p-6">
    <h2 lang="en" className="font-display text-3xl font-bold text-ink">
      {rule.title}
    </h2>
    <p className="text-xl leading-relaxed text-ink">{rule.rule}</p>
    {rule.table && <RuleTable table={rule.table} />}
    <ul lang="en" className="flex flex-wrap gap-2">
      {rule.examples.map((example) => (
        <li key={example} className="rounded-[14px] bg-surface-card px-4 py-2 font-display text-xl font-bold text-ink">
          {example}
        </li>
      ))}
    </ul>
    {rule.signalWords && rule.signalWords.length > 0 && (
      <p className="text-lg text-ink">
        <span className="font-bold">Слова-підказки:</span> <span lang="en">{rule.signalWords.join(", ")}</span>
      </p>
    )}
  </article>
);

const RuleTable = ({ table }: { table: NonNullable<Rule["table"]> }) => (
  <div className="overflow-x-auto rounded-[16px] bg-surface-card">
    <table lang="en" className="w-full text-left text-lg text-ink">
      <thead>
        <tr>
          {table.columns.map((column, index) => (
            <th key={index} scope="col" className="px-4 py-2 font-display font-bold text-brand-700">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, rowIndex) => (
          <tr key={rowIndex} className="border-t-2 border-line">
            {row.map((cell, index) => (
              <RuleCell key={index} isHeading={index === 0}>
                {cell}
              </RuleCell>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const RuleCell = ({ isHeading, children }: { isHeading: boolean; children: ReactNode }) =>
  isHeading ? (
    <th scope="row" className="px-4 py-2 font-bold text-ink-muted">
      {children}
    </th>
  ) : (
    <td className="px-4 py-2 font-semibold">{children}</td>
  );

const RuleReminder = ({ rules }: { rules: Rule[] }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-3">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="inline-flex items-center gap-2 rounded-full bg-gold-100 px-5 py-2 font-display text-lg font-bold text-gold-800 focus-visible:outline-none focus-visible:shadow-focus"
      >
        {isOpen ? (
          <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
        ) : (
          <Lightbulb aria-hidden="true" className="size-5" strokeWidth={2.5} />
        )}
        {isOpen ? "Сховати правило" : "Нагадати правило"}
      </button>
      {isOpen && rules.map((rule) => <RuleCard key={rule.title} rule={rule} />)}
    </div>
  );
};
