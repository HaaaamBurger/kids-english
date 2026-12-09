"use client";

import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Volume2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { PixelSticker } from "@/components/pixel-sticker";
import {
  Runner,
  RunnerShell,
  type Exit,
} from "@/app/play/[groupId]/lesson/[lessonId]/lesson-runner";
import type { BoardPlayer } from "@/app/play/[groupId]/lesson/[lessonId]/board-game";
import { cn } from "@/lib/cn";
import {
  lessonGrammarCards,
  parseBookPages,
  SCENARIO_STAGES,
  type ScenarioStageId,
} from "@/lib/lesson-scenario";
import { speakEnglish } from "@/lib/speak";
import { findSticker } from "@/lib/stickers";
import { useTeacherState, type GrammarBlock, type Lesson } from "@/lib/teacher-store";
import {
  BOARD_BUTTON_PRIMARY,
  BOARD_BUTTON_QUIET,
  BOARD_ROW,
  LESSON_STICKERS,
  LessonBoardShell,
} from "./lesson-board";
import { LiveAnswersSwitch } from "./live-answers-switch";

type PixelArt = { pixels: readonly string[] };

const STICKER_BOOK = findSticker("book") ?? LESSON_STICKERS.lightbulb;
const STICKER_MAP = findSticker("map") ?? LESSON_STICKERS.lightbulb;
const STICKER_COMPASS = findSticker("compass") ?? LESSON_STICKERS.lightbulb;
const STICKER_KEY = findSticker("key") ?? LESSON_STICKERS.lightbulb;

type ScenarioPresenterProps = {
  lesson: Lesson;
  stages: ScenarioStageId[];
  classPlayers: BoardPlayer[];
  exit: Exit;
};

const stageOf = (id: ScenarioStageId) =>
  SCENARIO_STAGES.find((stage) => stage.id === id) ?? SCENARIO_STAGES[0];

/** The class lesson stage by stage: each stage is its own screen, the teacher moves on when the class is ready. */
export const ScenarioPresenter = ({ lesson, stages, classPlayers, exit }: ScenarioPresenterProps) => {
  const [index, setIndex] = useState(0);
  // Games restart from the first one whenever the teacher comes back to them.
  const [visit, setVisit] = useState(0);
  const stage = stages[index] ?? stages[0];
  const next = stages[index + 1];
  const previous = stages[index - 1];

  const navRef = useRef<HTMLElement>(null);
  const goTo = (target: number) => {
    setIndex(target);
    setVisit((value) => value + 1);
    window.scrollTo({ top: 0 });
  };

  // "Назад" and "Далі" vanish on the first and last stage: keep focus on the stage the teacher is on.
  useEffect(() => {
    if (visit === 0) return;
    navRef.current?.querySelector<HTMLButtonElement>('[aria-current="step"]')?.focus();
  }, [visit]);

  const toolbar = (
    <nav ref={navRef} aria-label="Етапи уроку" className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
      <ol className="flex flex-wrap items-center gap-1 rounded-full border-2 border-line bg-surface-card p-1">
        {stages.map((id, stageIndex) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => goTo(stageIndex)}
              aria-current={stageIndex === index ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold transition-transform focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
                stageIndex === index ? "bg-brand-600 text-white" : "text-ink-muted hover:bg-surface-muted hover:text-ink",
              )}
            >
              <span aria-hidden="true">{stageIndex < index ? "✓" : stageIndex + 1}</span>
              <span className="sr-only">
                Етап {stageIndex + 1}
                {stageIndex < index ? " (пройдено)" : ""}:{" "}
              </span>
              {stageOf(id).title}
            </button>
          </li>
        ))}
      </ol>
      <div className="ml-auto flex items-center gap-3">
        {previous && (
          <button type="button" onClick={() => goTo(index - 1)} className={BOARD_BUTTON_QUIET}>
            <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
            Назад
          </button>
        )}
        {next ? (
          <button type="button" onClick={() => goTo(index + 1)} className={BOARD_BUTTON_PRIMARY}>
            Далі: {stageOf(next).title}
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
        ) : (
          <Link href={exit.href} className={BOARD_BUTTON_PRIMARY}>
            Завершити урок
          </Link>
        )}
      </div>
    </nav>
  );

  const screen = (
    <StageScreen
      key={`${stage}-${visit}`}
      stage={stage}
      lesson={lesson}
      classPlayers={classPlayers}
      exit={exit}
    />
  );

  // The console with its sky and grass is the "game zone": only the games stage plays in it.
  return stage === "games" ? (
    <RunnerShell exit={exit} toolbar={toolbar}>
      {screen}
    </RunnerShell>
  ) : (
    <LessonBoardShell exit={exit} toolbar={toolbar} decorated={stage === "explain"}>
      {screen}
    </LessonBoardShell>
  );
};

type StageScreenProps = {
  stage: ScenarioStageId;
  lesson: Lesson;
  classPlayers: BoardPlayer[];
  exit: Exit;
};

const StageScreen = ({ stage, lesson, classPlayers, exit }: StageScreenProps) => {
  switch (stage) {
    case "warmup":
      return <WarmupStage lesson={lesson} classPlayers={classPlayers} exit={exit} />;
    case "explain":
      return <ExplainStage lesson={lesson} />;
    case "games":
      return (
        <LiveAnswersSwitch lesson={lesson} classPlayers={classPlayers}>
          <GamesStage lesson={lesson} classPlayers={classPlayers} exit={exit} />
        </LiveAnswersSwitch>
      );
    case "speaking":
      return <SpeakingStage questions={lesson.scenario?.speaking?.questions ?? []} classPlayers={classPlayers} />;
    case "exit":
      return <ExitStage task={lesson.scenario?.exitTask ?? ""} />;
  }
};

/** A stage on the white slide: its name small on top, then the content. */
const StageFrame = ({
  stage,
  aside,
  children,
}: {
  stage: ScenarioStageId;
  /** Controls on the right of the stage name, e.g. which grammar card to show. */
  aside?: ReactNode;
  children: ReactNode;
}) => (
  <section aria-labelledby="stage-title" className="flex min-h-[460px] flex-col gap-6">
    <div className="flex flex-wrap items-center gap-3">
      <h1 id="stage-title" className="text-lg font-bold tracking-wide text-ink-muted uppercase">
        {stageOf(stage).title}
      </h1>
      {aside && <div className="ml-auto">{aside}</div>}
    </div>
    {children}
  </section>
);

/** Games of the lesson, restartable; the stage bar moves on when the class is done. */
const GamesStage = ({ lesson, classPlayers, exit }: Omit<StageScreenProps, "stage">) => {
  const [attempt, setAttempt] = useState(0);
  return (
    <Runner
      key={attempt}
      lesson={lesson}
      classPlayers={classPlayers}
      exit={exit}
      onRestart={() => setAttempt(attempt + 1)}
    />
  );
};

/** Same as the games' default number of rounds. */
const WARMUP_CARD_ROUNDS = 8;

const WarmupStage = ({ lesson, classPlayers, exit }: Omit<StageScreenProps, "stage">) => {
  const warmup = lesson.scenario?.warmup;
  const link = warmup?.link;
  const linkButton = link && (
    <a href={link.url} target="_blank" rel="noreferrer" className={`${BOARD_BUTTON_PRIMARY} mx-auto`}>
      <ExternalLink aria-hidden="true" className="size-5" strokeWidth={2.5} />
      {link.title || "Відкрити пісню"}
      <span className="sr-only"> (відкриється в новій вкладці)</span>
    </a>
  );

  if (warmup?.flashcards) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-bold tracking-wide text-ink-muted uppercase">{stageOf("warmup").title}</h1>
          <p className="text-lg text-ink-muted">· Пригадуємо слова уроку на картках</p>
          {linkButton && <div className="ml-auto">{linkButton}</div>}
        </div>
        <GamesStage
          lesson={{
            ...lesson,
            gameIds: ["flashcards"],
            // The warm-up cards can go through one word topic; the cards game itself may use another.
            gameSettings: {
              ...lesson.gameSettings,
              flashcards: {
                rounds: lesson.gameSettings?.flashcards?.rounds ?? WARMUP_CARD_ROUNDS,
                difficulty: lesson.gameSettings?.flashcards?.difficulty ?? "group",
                wordGroupId: warmup.wordGroupId,
              },
            },
          }}
          classPlayers={classPlayers}
          exit={exit}
        />
      </div>
    );
  }

  return (
    <StageFrame stage="warmup">
      <div className="my-auto flex flex-col items-center gap-6 text-center">
        <p lang="en" className="font-display text-5xl font-bold text-ink">
          Let&apos;s sing and move!
        </p>
        <p className="text-2xl text-ink-muted">Співаємо й рухаємося разом.</p>
        {linkButton}
      </div>
    </StageFrame>
  );
};

const ExplainStage = ({ lesson }: { lesson: Lesson }) => {
  const { units, grammarTemplates } = useTeacherState();
  const explain = lesson.scenario?.explain;
  const cards = explain?.grammar ? lessonGrammarCards(lesson, { units, grammarTemplates }) : [];
  const pages = parseBookPages(explain?.bookPages);
  const views = [
    ...cards.map((card, cardIndex) => ({ id: `grammar-${cardIndex}`, label: card.title })),
    ...(pages.length > 0 ? [{ id: "book", label: `Книга · с. ${pages.join(", ")}` }] : []),
  ];
  const [viewId, setViewId] = useState(views[0]?.id ?? "book");
  const card = cards[Number(viewId.replace("grammar-", ""))];

  const switcher = views.length > 1 && (
    <div role="group" aria-label="Що показуємо" className="flex flex-wrap gap-2">
      {views.map((view) => (
        <button
          key={view.id}
          type="button"
          onClick={() => setViewId(view.id)}
          aria-pressed={view.id === viewId}
          className="inline-flex items-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-4 py-1.5 font-bold text-ink transition-transform not-aria-pressed:hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
        >
          {view.label}
        </button>
      ))}
    </div>
  );

  return (
    <StageFrame stage="explain" aside={switcher}>
      {viewId === "book" ? <BookPages pages={pages} /> : card && <GrammarBoard key={viewId} block={card} />}
    </StageFrame>
  );
};

type ExplainPart = {
  id: string;
  label: string;
  /** One line under the heading: what this part is about. */
  hint: string;
  sticker: PixelArt;
  content: ReactNode;
};

/** A friendly emoji for a "when we use it" line, found by a word in its label; the order matters ("не подобається" before "подобається"). */
const USE_EMOJIS: [string, string][] = [
  ["не подобає", "👎"],
  ["подобає", "❤️"],
  ["звич", "🔁"],
  ["рутин", "🔁"],
  ["знову", "🔁"],
  ["факт", "🌍"],
  ["розклад", "⏰"],
  ["зараз", "👀"],
  ["навколо", "👀"],
  ["тимчасов", "⏳"],
  ["видно", "👀"],
  ["план", "📅"],
  ["намір", "🎯"],
  ["кілька подій", "🎬"],
  ["минул", "⏪"],
  ["істор", "📖"],
  ["уміння", "💪"],
  ["дозвіл", "✅"],
  ["прохання", "🙏"],
  ["найкращ", "🏆"],
  ["порівня", "⚖️"],
  ["зовнішн", "🪞"],
  ["речі", "🎒"],
  ["родин", "🏡"],
  ["кімнат", "🏠"],
  ["всередині", "📍"],
  ["під", "📍"],
  ["поруч", "📍"],
  ["скільки", "🔢"],
  ["запитати", "❓"],
  ["протилежн", "🔄"],
  ["виняток", "⚠️"],
  ["винятки", "⚠️"],
  ["більшість", "📚"],
  ["після", "✍️"],
  ["моє", "👤"],
  ["його", "👤"],
  ["наше", "👥"],
];

const emojiForUse = (label: string) => {
  const text = label.toLowerCase();
  return USE_EMOJIS.find(([word]) => text.includes(word))?.[1] ?? "✨";
};

/** Topics built with "to be" (Continuous, be going to, there is…) get the am / is / are reminder. */
const usesToBe = (block: GrammarBlock) => {
  const english = [block.title, ...(block.table?.rows.flat() ?? []), ...block.examples].join(" ");
  return /\b(am|is|are|isn't|aren't|'m|'re)\b/i.test(english) || /going to|continuous|to be/i.test(block.title);
};

const BE_FORMS = [
  { who: "I", be: "am", not: "am not" },
  { who: "he / she / it", be: "is", not: "isn't" },
  { who: "you / we / they", be: "are", not: "aren't" },
] as const;

/** "be" changes with the person: am / is / are, like the worksheet's side box. */
const ToBeBox = () => (
  <div className="flex flex-col gap-3 rounded-[16px] bg-surface-muted px-6 py-4">
    <p className="text-2xl font-bold text-ink">
      <span aria-hidden="true">🧩 </span>
      <span lang="en">be</span> — це <span lang="en">am / is / are</span>
    </p>
    <ul lang="en" className="grid gap-3 md:grid-cols-3">
      {BE_FORMS.map((form) => (
        <li key={form.be} className="rounded-[12px] bg-surface-card px-4 py-3 text-2xl text-ink">
          {form.who} → <b className="text-ink-brand">{form.be}</b>
          <span className="mt-1 block text-xl text-ink-muted">
            <span lang="uk">ні: </span>
            {form.not}
          </span>
        </li>
      ))}
    </ul>
  </div>
);

const SENTENCE_TYPES = [
  { mark: "+", name: "Розповідне", row: "bg-success-50", badge: "bg-ink-success" },
  { mark: "−", name: "Заперечне", row: "bg-pink-100/60", badge: "bg-ink-danger" },
  { mark: "?", name: "Питання", row: "bg-brand-50", badge: "bg-brand-600" },
] as const;

const isSignColumns = (columns: string[]) =>
  columns.length === 4 &&
  columns[1]?.trim() === "+" &&
  ["−", "-", "–"].includes(columns[2]?.trim() ?? "") &&
  columns[3]?.trim() === "?";

/**
  The rule's first sentence says what it is; the rest are the "Пам'ятай!" notes.
  A comparison ("A — …. B — ….") keeps every definition in the main text, one per line.
*/
const splitRule = (rule: string) => {
  const sentences = rule.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter(Boolean);
  if (sentences.length > 1 && sentences.every((sentence) => sentence.includes(" — "))) {
    return { main: sentences, notes: [] };
  }
  return { main: sentences.slice(0, 1), notes: sentences.slice(1) };
};

/**
  The grammar card at class-screen size, one section at a time, laid out like a printed grammar worksheet:
  a numbered heading, one line on what it is, then plain readable rows.
*/
const GrammarBoard = ({ block }: { block: GrammarBlock }) => {
  const [partIndex, setPartIndex] = useState(0);
  const uses = (block.uses ?? []).filter((use) => use.label || use.example);
  const signalWords = block.signalWords ?? [];
  const table = block.table && block.table.rows.length > 0 ? block.table : undefined;
  const rule = splitRule(block.rule);
  const toBe = usesToBe(block);

  const candidates: (ExplainPart | null)[] = [
    block.rule
      ? {
          id: "rule",
          label: "Що це?",
          hint: "💡 Коротко про правило",
          sticker: STICKER_BOOK,
          content: (
            <div className="flex flex-col gap-5">
              {rule.main.map((sentence) => (
                <p key={sentence} className="text-4xl leading-snug font-semibold text-balance text-ink">
                  {sentence}
                </p>
              ))}
              {rule.notes.length > 0 && <RememberBox notes={rule.notes} />}
            </div>
          ),
        }
      : null,
    uses.length > 0
      ? {
          id: "uses",
          label: "Коли вживаємо",
          hint: "🧭 Коли кажемо саме так",
          sticker: STICKER_COMPASS,
          content: (
            <ul className="grid gap-3 md:grid-cols-2">
              {uses.map((use, useIndex) => (
                <li key={useIndex} className="rounded-[16px] border-2 border-line px-6 py-4">
                  <span className="block text-3xl font-bold text-ink">
                    <span aria-hidden="true">{emojiForUse(use.label)} </span>
                    {use.label}
                  </span>
                  {use.example && (
                    <span lang="en" className="mt-1 block text-2xl text-ink-muted">
                      {use.example}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ),
        }
      : null,
    signalWords.length > 0
      ? {
          id: "signal",
          label: "Слова-підказки",
          hint: "⏰ Бачиш таке слово — згадай це правило",
          sticker: STICKER_KEY,
          content: (
            <ul lang="en" className="flex flex-wrap gap-3">
              {signalWords.map((word) => (
                <li key={word} className="rounded-full bg-surface-muted px-6 py-3 text-3xl font-bold text-ink">
                  {word}
                </li>
              ))}
            </ul>
          ),
        }
      : null,
    table || toBe
      ? {
          id: "table",
          label: "Будова",
          hint: table && isSignColumns(table.columns) ? "🧱 Як будуємо речення: так, ні і питання" : "🧱 Як це будується",
          sticker: STICKER_MAP,
          content: (
            <div className="flex flex-col gap-5">
              {toBe && <ToBeBox />}
              {table && (isSignColumns(table.columns) ? <SentenceTypesTable table={table} /> : <PlainTable table={table} />)}
            </div>
          ),
        }
      : null,
    block.examples.length > 0
      ? {
          id: "examples",
          label: "Приклади",
          hint: "🔊 Послухай і повтори",
          sticker: LESSON_STICKERS.speech,
          content: (
            <ol className="flex flex-col gap-3">
              {block.examples.map((example, exampleIndex) => (
                <li
                  key={`${example}-${exampleIndex}`}
                  className="flex items-center gap-4 border-b-2 border-line pb-3 text-3xl text-ink last:border-b-0"
                >
                  <span aria-hidden="true" className="w-8 shrink-0 font-bold text-ink-muted">
                    {exampleIndex + 1}.
                  </span>
                  <span lang="en" className="font-semibold">
                    {example}
                  </span>
                  <SpeakButton text={example} />
                </li>
              ))}
            </ol>
          ),
        }
      : null,
  ];
  const parts = candidates.filter((part): part is ExplainPart => part !== null);

  const part = parts[partIndex] ?? parts[0];
  const nextPart = parts[partIndex + 1];
  const previousPart = parts[partIndex - 1];
  const partNumber = part ? parts.indexOf(part) + 1 : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 lang="en" className="font-display text-4xl font-bold text-ink">
          {block.title}
        </h2>
        {parts.length > 1 && (
          <div role="group" aria-label="Частини пояснення" className="flex flex-wrap gap-1 rounded-full bg-surface-muted p-1">
            {parts.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPartIndex(itemIndex)}
                aria-pressed={item.id === part?.id}
                className="rounded-full px-4 py-2 text-lg font-bold text-ink-muted transition-transform not-aria-pressed:hover:text-ink focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] aria-pressed:bg-brand-600 aria-pressed:text-white"
              >
                <span aria-hidden="true">{itemIndex + 1} </span>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {!part && (
        <p className="text-xl text-ink-muted">Для цієї теми ще немає правила. Заповніть його в редакторі юніту.</p>
      )}
      {part && (
        <section
          key={part.id}
          aria-labelledby="explain-part-title"
          className="flex flex-col gap-6 rounded-[24px] border-2 border-brand-200 px-8 py-7"
        >
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display text-2xl font-bold text-white"
            >
              {partNumber}
            </span>
            <div className="min-w-0">
              <h3
                id="explain-part-title"
                className="relative w-max max-w-full px-5 py-2 font-display text-3xl font-bold text-brand-900"
              >
                <HandCircle />
                <span className="relative">{part.label}</span>
              </h3>
              <p className="mt-1 px-1 text-lg text-ink-muted">{part.hint}</p>
            </div>
            <PixelSticker sticker={part.sticker} className="ml-auto size-14 shrink-0" />
          </div>
          {part.content}
        </section>
      )}
      {parts.length > 1 && (
        <div className="flex justify-end gap-3">
          {previousPart && (
            <button type="button" onClick={() => setPartIndex(partIndex - 1)} className={BOARD_BUTTON_QUIET}>
              <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
              {previousPart.label}
            </button>
          )}
          {nextPart && (
            <button type="button" onClick={() => setPartIndex(partIndex + 1)} className={BOARD_BUTTON_QUIET}>
              Далі: {nextPart.label}
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/** A thick marker loop around a heading, drawn twice like a quick pen stroke on a worksheet. Decorative. */
const HandCircle = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 200 80"
    preserveAspectRatio="none"
    fill="none"
    className="pointer-events-none absolute -inset-x-3 -inset-y-2 h-[calc(100%+1rem)] w-[calc(100%+1.5rem)] overflow-visible text-brand-500"
  >
    <path
      d="M160 10 C 100 -2, 22 4, 8 36 C -4 64, 66 80, 122 75 C 176 70, 200 48, 191 25 C 183 6, 136 2, 84 9"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
    <path
      d="M84 9 C 50 14, 26 22, 20 30"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      opacity="0.55"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

/** The little words that change between +, − and ?: helpers like am / is / are, do / does and not. */
const KEY_WORD = /\b(am|is|are|was|were|do|does|did|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|not|will|won't|can|can't|have|has|haven't|hasn't)\b|'m\b|'s\b|'re\b/gi;

/** Shows a form with its helper words in the accent colour, so children see what changes. */
const MarkKeyWords = ({ text }: { text: string }) => {
  const pieces: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(KEY_WORD)) {
    const start = match.index ?? 0;
    pieces.push(text.slice(last, start));
    pieces.push(
      <b key={start} className="font-bold text-ink-brand">
        {match[0]}
      </b>,
    );
    last = start + match[0].length;
  }
  pieces.push(text.slice(last));
  return <>{pieces}</>;
};

const RememberBox = ({ notes }: { notes: string[] }) => (
  <div className="flex items-start gap-4 rounded-[16px] bg-gold-100 px-6 py-4">
    <PixelSticker sticker={LESSON_STICKERS.lightbulb} className="size-10 shrink-0" />
    <div>
      <p className="text-xl font-bold text-gold-800">Пам&apos;ятай!</p>
      <ul className="mt-1 flex list-disc flex-col gap-1 pl-6 text-2xl text-ink">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  </div>
);

/**
  A "+ / − / ?" table turned the way a worksheet shows it: one row per sentence type,
  one column per group of persons ("I / you / we / they", "he / she / it").
*/
const SentenceTypesTable = ({ table }: { table: NonNullable<GrammarBlock["table"]> }) => (
  <div className="overflow-hidden rounded-[16px] border-2 border-line">
    <table className="w-full text-left text-2xl">
      <thead className="bg-surface-muted">
        <tr>
          <th scope="col" className="px-5 py-3 text-xl font-bold text-ink-muted">
            Тип речення
          </th>
          {table.rows.map((row, rowIndex) => (
            <th key={rowIndex} scope="col" lang="en" className="px-5 py-3 font-bold text-ink">
              {row[0]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {SENTENCE_TYPES.map((type, typeIndex) => (
          <tr key={type.mark} className={cn("border-t-2 border-line", type.row)}>
            <th scope="row" className="px-5 py-4 font-bold text-ink">
              <span className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-xl text-white", type.badge)}
                >
                  {type.mark}
                </span>
                {type.name}
              </span>
            </th>
            {table.rows.map((row, rowIndex) => (
              <td key={rowIndex} lang="en" className="px-5 py-4 text-ink">
                <MarkKeyWords text={row[typeIndex + 1] ?? ""} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const PlainTable = ({ table }: { table: NonNullable<GrammarBlock["table"]> }) => (
  <div className="overflow-hidden rounded-[16px] border-2 border-line">
    <table className="w-full text-left text-2xl">
      <thead className="bg-surface-muted">
        <tr>
          {table.columns.map((column, columnIndex) => (
            <th key={columnIndex} scope="col" className="px-5 py-3 font-bold text-ink">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, rowIndex) => (
          <tr key={rowIndex} className="border-t-2 border-line">
            {row.map((cell, cellIndex) => (
              <td key={cellIndex} className={cn("px-5 py-4 text-ink", cellIndex === 0 && "font-bold")}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

/**
  Pages of the teacher's own PDF, opened from her computer for this lesson only.
  The file stays in this tab: nothing is uploaded or saved, so the book is never shown to children elsewhere.
*/
const BookPages = ({ pages }: { pages: number[] }) => {
  const [fileUrl, setFileUrl] = useState<string>();
  const [page, setPage] = useState(pages[0] ?? 1);

  useEffect(() => () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  if (!fileUrl) {
    return (
      <div className="my-auto flex flex-col items-center gap-4 text-center">
        <PixelSticker sticker={STICKER_BOOK} className="size-16" />
        <p className="max-w-xl text-lg text-ink-muted">
          Відкрийте PDF книги зі свого комп&apos;ютера. Він покажеться лише в цій вкладці й нікуди не
          завантажується.
        </p>
        <label className={`${BOARD_BUTTON_PRIMARY} cursor-pointer has-focus-visible:shadow-focus`}>
          <input
            type="file"
            accept="application/pdf"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) setFileUrl(URL.createObjectURL(file));
            }}
          />
          <BookOpen aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Відкрити PDF книги
        </label>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {pages.length > 1 && (
        <div role="group" aria-label="Сторінки" className="flex flex-wrap justify-center gap-2">
          {pages.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPage(item)}
              aria-pressed={item === page}
              className="min-w-12 rounded-full border-2 border-line-strong bg-surface-card px-4 py-2 font-display font-bold text-ink not-aria-pressed:hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
            >
              <span className="sr-only">Сторінка </span>
              {item}
            </button>
          ))}
        </div>
      )}
      {/* A new src per page: Chrome's viewer ignores a changed #page on the same document. */}
      <iframe
        key={page}
        // navpanes=0 hides the thumbnails, so the class sees only the chosen page.
        src={`${fileUrl}#page=${page}&navpanes=0&view=FitH`}
        title={`Книга, сторінка ${page}`}
        className="h-[70vh] w-full rounded-[20px] border-2 border-line bg-surface-muted"
      />
    </div>
  );
};

const SpeakingStage = ({ questions, classPlayers }: { questions: string[]; classPlayers: BoardPlayer[] }) => {
  const [questionIndex, setQuestionIndex] = useState(0);
  // Who answered which question; only on this screen, nothing is saved.
  const [answered, setAnswered] = useState<Record<number, string[]>>({});
  const question = questions[questionIndex] ?? "";
  const answeredNow = answered[questionIndex] ?? [];

  const toggleAnswered = (studentId: string) =>
    setAnswered((prev) => ({
      ...prev,
      [questionIndex]: answeredNow.includes(studentId)
        ? answeredNow.filter((id) => id !== studentId)
        : [...answeredNow, studentId],
    }));

  return (
    <StageFrame stage="speaking">
      <div className={cn(BOARD_ROW, "flex flex-col items-center gap-4 py-10")}>
        <p className="text-lg font-bold text-ink-muted">
          Питання {questionIndex + 1} з {questions.length}
        </p>
        <div className="flex items-center gap-5">
          <p lang="en" aria-live="polite" className="font-display text-5xl leading-tight font-bold text-balance text-ink">
            {question}
          </p>
          <SpeakButton text={question} large />
        </div>
      </div>
      {classPlayers.length > 0 ? (
        <div>
          <p id="answered-label" className="mb-3 text-center text-base font-bold text-ink-muted">
            Хто відповів: {answeredNow.length} з {classPlayers.length}
          </p>
          <ul aria-labelledby="answered-label" className="flex flex-wrap justify-center gap-3">
            {classPlayers.map((player) => {
              const isAnswered = answeredNow.includes(player.id);
              return (
                <li key={player.id}>
                  <button
                    type="button"
                    onClick={() => toggleAnswered(player.id)}
                    aria-pressed={isAnswered}
                    className={cn(
                      "flex items-center gap-3 rounded-full border-2 py-1.5 pr-5 pl-1.5 text-lg font-bold transition-transform focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
                      isAnswered
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-line-strong bg-surface-card text-ink hover:bg-surface-muted",
                    )}
                  >
                    <GroupAvatar avatar={player.avatar} size="sm" className="rounded-full" />
                    {player.name}
                    <span aria-hidden="true">{isAnswered ? "✓" : ""}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="text-center text-ink-muted">Коли учні приєднаються, тут можна буде відмічати, хто відповів.</p>
      )}
      <div className="mt-auto flex justify-center gap-3">
        <button
          type="button"
          onClick={() => setQuestionIndex(Math.max(questionIndex - 1, 0))}
          aria-disabled={questionIndex === 0}
          className={`${BOARD_BUTTON_QUIET} aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
        >
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Попереднє
        </button>
        <button
          type="button"
          onClick={() => setQuestionIndex(Math.min(questionIndex + 1, questions.length - 1))}
          aria-disabled={questionIndex >= questions.length - 1}
          className={`${BOARD_BUTTON_PRIMARY} aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
        >
          Наступне питання
          <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
        </button>
      </div>
    </StageFrame>
  );
};

const ExitStage = ({ task }: { task: string }) => (
  <StageFrame stage="exit">
    <div className="my-auto flex flex-col items-center gap-8 text-center">
      <div className={cn(BOARD_ROW, "flex items-center gap-5 px-10 py-8")}>
        <p className="font-display text-5xl leading-tight font-bold text-balance text-ink">{task}</p>
        <SpeakButton text={task} large />
      </div>
      <p lang="en" className="font-display text-3xl font-bold text-ink-brand">
        Great job today! Bye! 👋
      </p>
    </div>
  </StageFrame>
);

const SpeakButton = ({ text, large = false }: { text: string; large?: boolean }) => (
  <button
    type="button"
    onClick={() => speakEnglish(text)}
    aria-label={`Послухати: ${text}`}
    className={cn(
      "flex shrink-0 items-center justify-center rounded-full border-2 border-line-strong bg-surface-card text-ink-brand transition-transform hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.95]",
      large ? "size-14" : "size-11",
    )}
  >
    <Volume2 aria-hidden="true" className={large ? "size-7" : "size-5"} strokeWidth={2.25} />
  </button>
);
