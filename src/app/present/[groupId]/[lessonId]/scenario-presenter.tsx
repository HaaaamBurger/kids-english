"use client";

import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Volume2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LessonSong } from "@/lib/song";
import { GroupAvatar } from "@/components/group-avatar";
import { PixelSticker } from "@/components/pixel-sticker";
import {
  Runner,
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
import { useTeacherState, type GrammarBlock, type HomeworkReview, type Lesson, type LessonScenario } from "@/lib/teacher-store";
import {
  BOARD_BUTTON_PRIMARY,
  BOARD_BUTTON_QUIET,
  LESSON_STICKERS,
  LessonBoardShell,
} from "./lesson-board";
import { CoverSlide } from "./cover-slide";
import { LiveAnswersSwitch } from "./live-answers-switch";
import { SlideCard } from "./slide-card";
import { SlideRibbon } from "./slide-ribbon";
import { SlideEditor } from "./slide-editor";
import { SongBoard } from "./song-stage";
import { DialogueBoard } from "./speaking-dialogue";
import { useSlideKeys } from "./use-slide-keys";
import { WellDoneSlide } from "./well-done-slide";
import { WordSlides } from "./word-slides";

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
  /** A ready lesson shown from the library: it is not in any group yet, so its slides can't be edited here. */
  isPreview?: boolean;
};

/** A screen of the class show: a scenario stage, or the word slides and the final slide the presenter adds itself. */
type SlideStep = ScenarioStageId | "words" | "finish";

const WORDS_STEP = { id: "words", title: "Слова", emoji: "🖼️" } as const;
const FINISH_STEP = { id: "finish", title: "Well done!", emoji: "🎉" } as const;

const stageOf = (id: SlideStep) => {
  if (id === "words") return WORDS_STEP;
  if (id === "finish") return FINISH_STEP;
  return SCENARIO_STAGES.find((stage) => stage.id === id) ?? SCENARIO_STAGES[0];
};

/** The word slides come right after the warm-up (or first): the class sees the words before the rule and the games. */
const withWordSlides = (lesson: Lesson, stages: ScenarioStageId[]): SlideStep[] => {
  if (lesson.words.length === 0) return stages;
  const at = stages[0] === "warmup" ? 1 : 0;
  return [...stages.slice(0, at), "words", ...stages.slice(at)];
};

/** Long screens that don't fit a 16:9 card: they take the whole screen, without the frame. */
const OPEN_STAGES: SlideStep[] = ["song", "explain", "games", "speaking", "exit", "review"];

/** The warm-up cards repeat the word slides, so the class screen keeps only a warm-up song link. */
const withoutWarmupCards = (lesson: Lesson, stages: ScenarioStageId[]): ScenarioStageId[] =>
  lesson.scenario?.warmup?.link ? stages : stages.filter((id) => id !== "warmup");

/** The class lesson stage by stage: each stage is its own screen, the teacher moves on when the class is ready. */
export const ScenarioPresenter = ({ lesson, stages: scenarioStages, classPlayers, exit, isPreview = false }: ScenarioPresenterProps) => {
  const stages: SlideStep[] = [...withWordSlides(lesson, withoutWarmupCards(lesson, scenarioStages)), "finish"];
  // -1 is the title slide the class sees first; 0… are the stages.
  const [index, setIndex] = useState(-1);
  // Games restart from the first one whenever the teacher comes back to them.
  const [visit, setVisit] = useState(0);
  // Stepping back into the word slides opens the last word, like turning a page back.
  const [cameBack, setCameBack] = useState(false);
  const onCover = index < 0;
  const stage = stages[index] ?? stages[0];
  const next = stages[index + 1];
  const previous = index >= 0;

  const navRef = useRef<HTMLElement>(null);
  const goTo = (target: number, fromEnd = false) => {
    setCameBack(fromEnd);
    setIndex(target);
    setVisit((value) => value + 1);
    window.scrollTo({ top: 0 });
  };

  // "Назад" and "Далі" vanish on the first and last stage: keep focus on the stage the teacher is on.
  useEffect(() => {
    if (visit === 0) return;
    navRef.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
  }, [visit]);

  // Like a presentation: ← and → turn the slides. Games keep the keys for themselves.
  const inGames = !onCover && stage === "games";
  const lastIndex = stages.length - 1;
  useEffect(() => {
    if (inGames) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowRight" && index < lastIndex) {
        setCameBack(false);
        setIndex(index + 1);
        setVisit((value) => value + 1);
      }
      if (event.key === "ArrowLeft" && index > -1) {
        setCameBack(true);
        setIndex(index - 1);
        setVisit((value) => value + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inGames, index, lastIndex]);

  // Like a deck: numbered dots along the bottom of the slide jump to any slide; the arrows turn them one by one.
  const slideTitles = ["Старт", ...stages.map((id) => stageOf(id).title)];
  const ROUND_BUTTON =
    "grid size-11 place-items-center rounded-full transition-transform focus-visible:outline-none focus-visible:shadow-focus active:scale-95 disabled:opacity-30";
  const toolbar = (
    <nav ref={navRef} aria-label="Слайди" className="flex items-center justify-between gap-4">
      <ol className="flex flex-wrap items-center gap-1.5">
        {slideTitles.map((title, slide) => {
          const isCurrent = slide === index + 1;
          return (
            <li key={title}>
              <button
                type="button"
                onClick={() => goTo(slide - 1)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Слайд ${slide + 1}: ${title}`}
                title={title}
                className={cn(
                  "grid h-9 min-w-9 place-items-center rounded-full px-2 text-base font-bold tabular-nums transition-[transform,background-color] focus-visible:outline-none focus-visible:shadow-focus active:scale-95",
                  isCurrent
                    ? "bg-brand-600 px-4 text-white"
                    : "bg-brand-900/10 text-brand-800 hover:bg-brand-900/20",
                )}
              >
                {isCurrent ? `${slide + 1} · ${title}` : slide + 1}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => goTo(index - 1, true)}
          disabled={!previous}
          aria-label="Попередній слайд"
          className={cn(ROUND_BUTTON, "bg-brand-900/10 text-brand-800 hover:bg-brand-900/20")}
        >
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.75} />
        </button>
        {next ? (
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label={`Далі: ${stageOf(next).title}`}
            className={cn(ROUND_BUTTON, "bg-brand-600 text-white hover:bg-brand-700")}
          >
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.75} />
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
      cameBack={cameBack}
    />
  );

  if (onCover) {
    return (
      <LessonBoardShell exit={exit} toolbar={toolbar} pattern={lesson.slides?.pattern} cardTone={lesson.slides?.card} theme={lesson.slides?.theme}>
        <CoverSlide lesson={lesson} />
        {!isPreview && <SlideEditor lesson={lesson} />}
      </LessonBoardShell>
    );
  }

  // Games play on the same festive slide as the rest of the lesson, so the class screen keeps one look.
  return (
    <LessonBoardShell exit={exit} toolbar={toolbar} decorated={stage === "explain"} framed={!OPEN_STAGES.includes(stage)} openLook={stage === "games" ? "stamp" : "panel"} pattern={lesson.slides?.pattern} cardTone={lesson.slides?.card} theme={lesson.slides?.theme}>
      {screen}
      {!isPreview && <SlideEditor lesson={lesson} />}
    </LessonBoardShell>
  );
};

type StageScreenProps = {
  stage: SlideStep;
  lesson: Lesson;
  classPlayers: BoardPlayer[];
  exit: Exit;
  /** The teacher stepped back into this stage from the next one. */
  cameBack?: boolean;
};

const StageScreen = ({ stage, lesson, classPlayers, exit, cameBack = false }: StageScreenProps) => {
  switch (stage) {
    case "words":
      return <WordSlides lesson={lesson} startAtEnd={cameBack} />;
    case "finish":
      return <WellDoneSlide lesson={lesson} />;
    case "song":
      return <SongStage lesson={lesson} />;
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
      return <SpeakingStage speaking={lesson.scenario?.speaking} classPlayers={classPlayers} />;
    case "exit":
      return <ExitStage task={lesson.scenario?.exitTask ?? ""} />;
    case "review":
      return <ReviewStage reviews={lesson.scenario?.homeworkReview ?? []} />;
  }
};

/** «Ваше ДЗ»: each child's card with what went well and their mistakes, the wrong bit crossed out and the fix beside. */
const ReviewStage = ({ reviews }: { reviews: HomeworkReview[] }) => (
  <StageFrame stage="review" ribbon="Your homework">
    <div className="grid gap-8 lg:grid-cols-2">
      {reviews.map((review) => (
        <SlideCard key={review.student} label={review.student} emoji="📝" className="px-7 pb-7">
          <div className="flex flex-col gap-4 pr-14">
            {review.praise && (
              <p className="rounded-[16px] bg-mint-100 px-4 py-2 text-xl font-semibold text-mint-700">{review.praise}</p>
            )}
            <ul className="flex flex-col gap-3">
              {review.mistakes.map((mistake) => (
                <li key={mistake.wrong} className="flex flex-col gap-0.5">
                  <p lang="en" className="flex flex-wrap items-baseline gap-x-3 text-2xl">
                    <s className="text-ink-danger decoration-ink-danger decoration-wavy decoration-2">{mistake.wrong}</s>
                    <span aria-hidden="true" className="text-ink-muted">→</span>
                    <span className="sr-only">правильно:</span>
                    <strong className="text-ink-success">{mistake.right}</strong>
                  </p>
                  {mistake.note && <p className="text-lg text-ink-muted">{mistake.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        </SlideCard>
      ))}
    </div>
  </StageFrame>
);

/** A stage on the white slide: its name small on top, an English ribbon if it has one, then the content. */
const StageFrame = ({
  stage,
  aside,
  ribbon,
  children,
}: {
  stage: SlideStep;
  /** Controls on the right of the stage name, e.g. which grammar card to show. */
  aside?: ReactNode;
  /** A short English title for the class on the ribbon banner, e.g. "Let's talk!". */
  ribbon?: string;
  children: ReactNode;
}) => (
  <section aria-labelledby="stage-title" className="flex min-h-[460px] flex-col gap-6">
    <div className="flex flex-wrap items-center gap-3">
      <h1 id="stage-title" className="text-lg font-bold tracking-wide text-ink-muted uppercase">
        {stageOf(stage).title}
      </h1>
      {aside && <div className="ml-auto">{aside}</div>}
    </div>
    {ribbon && <SlideRibbon title={ribbon} lang="en" />}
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
    <StageFrame stage="warmup" ribbon="Let's sing and move!">
      <div className="my-auto flex flex-col items-center gap-6 text-center">
        <p className="text-3xl font-semibold text-ink">Співаємо й рухаємося разом.</p>
        {linkButton}
      </div>
    </StageFrame>
  );
};

/** «Пісня»: the lyrics the teacher pasted, taken apart word by word, and the «знайди слово» game. */
const SongStage = ({ lesson }: { lesson: Lesson }) => {
  const songs = lessonSongs(lesson);
  const [songIndex, setSongIndex] = useState(0);
  const song = songs[songIndex] ?? songs[0];
  if (!song) return null;

  return (
    <StageFrame stage="song" ribbon={song.title || "Let's sing!"}>
      {songs.length > 1 && (
        <div role="group" aria-label="Пісні уроку" className="flex flex-wrap justify-center gap-3">
          {songs.map((item, itemIndex) => (
            <button
              key={`${item.title}-${itemIndex}`}
              type="button"
              onClick={() => setSongIndex(itemIndex)}
              aria-pressed={itemIndex === songIndex}
              className={`inline-flex items-center gap-2 rounded-[16px] px-5 py-2 text-lg font-bold shadow-[0_4px_0_rgb(36_27_51/0.16)] transition-transform not-aria-pressed:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 aria-pressed:rotate-0 aria-pressed:bg-brand-600 aria-pressed:text-white aria-pressed:shadow-[0_4px_0_var(--color-brand-900)] ${PART_TAG_TONES[itemIndex % PART_TAG_TONES.length]}`}
            >
              <span aria-hidden="true">🎵</span>
              <span lang="en">{item.title || `Пісня ${itemIndex + 1}`}</span>
            </button>
          ))}
        </div>
      )}
      <SongBoard key={songIndex} song={song} />
    </StageFrame>
  );
};

/** The lesson's main song (when it has lyrics or a link) and then its other songs. */
const lessonSongs = (lesson: Lesson): LessonSong[] => {
  const main = lesson.scenario?.song;
  const hasMain = Boolean(main?.lyrics.trim() || main?.url?.trim());
  return [...(main && hasMain ? [main] : []), ...(lesson.scenario?.moreSongs ?? [])];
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

/** Pastel sticker tags for the parts of the explanation, a little tilted, after the brand's labels. */
const PART_TAG_TONES = [
  "bg-peach-100 text-peach-700 -rotate-2",
  "bg-mint-100 text-mint-700 rotate-1",
  "bg-sky-100 text-sky-700 -rotate-1",
  "bg-lime-300 text-lime-700 rotate-2",
  "bg-pink-100 text-pink-700 -rotate-1",
];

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

/** "be" changes with the person: am / is / are, one bright pill per person, like the worksheet's side box. */
const ToBeBox = () => (
  <div className="flex flex-wrap items-center gap-3">
    <p className="text-2xl font-bold text-ink">
      <span aria-hidden="true">🧩 </span>
      <span lang="en">be</span> =
    </p>
    <ul lang="en" className="flex flex-wrap gap-3">
      {BE_FORMS.map((form, formIndex) => (
        <li
          key={form.be}
          className={cn(
            "rounded-full px-5 py-2 text-2xl text-ink shadow-[0_4px_0_rgb(0_0_0/0.12)]",
            BRIGHT_FILLS[formIndex % BRIGHT_FILLS.length],
          )}
        >
          {form.who} → <b className="text-ink-brand">{form.be}</b>
          <span className="text-xl text-ink-muted"> · {form.not}</span>
        </li>
      ))}
    </ul>
  </div>
);

/** Bright fills taken in turn for chips and emoji tiles on the explanation slides: lime, peach, lilac. */
const BRIGHT_FILLS = ["bg-lime-300", "bg-peach-100", "bg-brand-200"];

/** Every other chip tilts the other way, like stickers stuck by hand. */
const tiltOf = (index: number) => (index % 2 === 0 ? "-rotate-1" : "rotate-1");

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
            <div className="flex flex-col gap-7">
              <div className="flex flex-col gap-3 rounded-[24px] bg-surface-card px-9 py-7 shadow-[0_5px_0_rgb(0_0_0/0.14)]">
                {rule.main.map((sentence) => (
                  <p key={sentence} className="font-display text-3xl leading-snug font-bold text-balance text-ink">
                    <MarkKeyWords text={sentence} />
                  </p>
                ))}
              </div>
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
            <ul className="grid gap-4 md:grid-cols-2">
              {uses.map((use, useIndex) => (
                <li
                  key={useIndex}
                  className="flex items-start gap-5 rounded-[22px] bg-surface-card px-6 py-5 shadow-[0_5px_0_rgb(0_0_0/0.14)]"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-16 shrink-0 place-items-center rounded-[18px] text-3xl",
                      BRIGHT_FILLS[useIndex % BRIGHT_FILLS.length],
                      tiltOf(useIndex),
                    )}
                  >
                    {emojiForUse(use.label)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-2xl leading-tight font-bold text-ink">{use.label}</p>
                    {use.example && (
                      <p lang="en" className="mt-2 text-xl text-ink">
                        <MarkKeyWords text={use.example} />
                      </p>
                    )}
                  </div>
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
            <ul lang="en" className="flex flex-wrap gap-5 py-2">
              {signalWords.map((word, wordIndex) => (
                <li
                  key={word}
                  className={cn(
                    "rounded-full px-6 py-2.5 text-2xl font-bold text-ink shadow-[0_5px_0_rgb(0_0_0/0.14)]",
                    BRIGHT_FILLS[wordIndex % BRIGHT_FILLS.length],
                    tiltOf(wordIndex),
                  )}
                >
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
          hint: table && isSignColumns(table.columns) ? "📐 Як будуємо речення: так, ні і питання" : "📐 Як це будується",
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
                  className="flex items-center gap-5 rounded-[22px] bg-surface-card px-6 py-4 text-2xl text-ink shadow-[0_5px_0_rgb(0_0_0/0.14)]"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full font-display text-xl font-bold text-ink",
                      BRIGHT_FILLS[exampleIndex % BRIGHT_FILLS.length],
                    )}
                  >
                    {exampleIndex + 1}
                  </span>
                  <span lang="en" className="flex-1 font-semibold">
                    <MarkKeyWords text={example} />
                  </span>
                  <SpeakButton text={example} large />
                </li>
              ))}
            </ol>
          ),
        }
      : null,
  ];
  const parts = candidates.filter((part): part is ExplainPart => part !== null);

  useSlideKeys(partIndex, parts.length - 1, setPartIndex);

  const part = parts[partIndex] ?? parts[0];
  const nextPart = parts[partIndex + 1];
  const previousPart = parts[partIndex - 1];
  const partNumber = part ? parts.indexOf(part) + 1 : 0;

  return (
    <div className="flex flex-col gap-9">
      <SlideRibbon title={block.title} lang="en" />
      {parts.length > 1 && (
        <div role="group" aria-label="Частини пояснення" className="flex flex-wrap justify-center gap-x-3 gap-y-3">
          {parts.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPartIndex(itemIndex)}
              aria-pressed={item.id === part?.id}
              className={`inline-flex items-center gap-2 rounded-[16px] px-5 py-2 text-lg font-bold shadow-[0_4px_0_rgb(36_27_51/0.16)] transition-transform not-aria-pressed:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 aria-pressed:rotate-0 aria-pressed:bg-brand-600 aria-pressed:text-white aria-pressed:shadow-[0_4px_0_var(--color-brand-900)] ${PART_TAG_TONES[itemIndex % PART_TAG_TONES.length]}`}
            >
              <span aria-hidden="true">{hintEmoji(item.hint)}</span>
              <span>
                <span aria-hidden="true">{itemIndex + 1}. </span>
                {item.label}
              </span>
            </button>
          ))}
        </div>
      )}
      {!part && (
        <p className="text-xl text-ink-muted">Для цієї теми ще немає правила. Заповніть його в редакторі юніту.</p>
      )}
      {part && (
        <section key={part.id} aria-labelledby="explain-part-title">
          <SlideCard
            labelId="explain-part-title"
            emoji={hintEmoji(part.hint)}
            label={
              <>
                <span aria-hidden="true">{partNumber}. </span>
                {part.label}
              </>
            }
          >
            <p className="pr-24 text-xl font-semibold text-ink-muted">{hintText(part.hint)}</p>
            {part.content}
          </SlideCard>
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
            <button type="button" onClick={() => setPartIndex(partIndex + 1)} className={BOARD_BUTTON_PRIMARY}>
              Далі: {nextPart.label}
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/** A part's hint starts with its emoji: «💡 Коротко про правило». */
const hintEmoji = (hint: string) => hint.split(" ")[0] ?? "";
const hintText = (hint: string) => hint.split(" ").slice(1).join(" ");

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

/** The rule's extra notes on a yellow sticky note pinned to the card. */
const RememberBox = ({ notes }: { notes: string[] }) => (
  <div className="relative flex max-w-4xl -rotate-1 items-start gap-5 self-start rounded-[18px] bg-gold-100 px-7 pt-6 pb-5 shadow-[0_5px_0_rgb(0_0_0/0.14)]">
    <span aria-hidden="true" className="absolute -top-4 left-1/2 -translate-x-1/2 text-3xl">
      📌
    </span>
    <PixelSticker sticker={LESSON_STICKERS.lightbulb} className="size-12 shrink-0" />
    <div>
      <p className="font-display text-xl font-bold text-gold-800">Пам&apos;ятай!</p>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-6 text-xl text-ink">
        {notes.map((note) => (
          <li key={note}>
            <MarkKeyWords text={note} />
          </li>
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
  <div className="overflow-hidden rounded-[20px] bg-surface-card shadow-[0_5px_0_rgb(0_0_0/0.14)]">
    <table className="w-full text-left text-xl">
      <thead className="bg-brand-100">
        <tr>
          <th scope="col" className="px-5 py-3 text-xl font-bold text-brand-800">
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
  <div className="overflow-hidden rounded-[20px] bg-surface-card shadow-[0_5px_0_rgb(0_0_0/0.14)]">
    <table className="w-full text-left text-xl">
      <thead className="bg-brand-100">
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

type SpeakingPart = "questions" | "dialogue";

const SpeakingStage = ({
  speaking,
  classPlayers,
}: {
  speaking: LessonScenario["speaking"];
  classPlayers: BoardPlayer[];
}) => {
  const questions = speaking?.questions ?? [];
  const dialogue = speaking?.dialogue?.lines.length ? speaking.dialogue : undefined;
  const [part, setPart] = useState<SpeakingPart>(questions.length > 0 ? "questions" : "dialogue");
  const hasBoth = questions.length > 0 && dialogue !== undefined;

  return (
    <StageFrame stage="speaking" ribbon={part === "dialogue" ? "Act it out!" : "Let's talk!"}>
      {hasBoth && (
        <div role="tablist" aria-label="Частина говоріння" className="flex justify-center gap-2">
          {(
            [
              ["questions", "💬 Питання"],
              ["dialogue", "🎭 Діалог"],
            ] as const
          ).map(([id, title]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={part === id}
              onClick={() => setPart(id)}
              className={cn(
                "rounded-full border-2 px-5 py-2 text-lg font-bold focus-visible:outline-none focus-visible:shadow-focus",
                part === id
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-line-strong bg-surface-card text-ink hover:bg-surface-muted",
              )}
            >
              {title}
            </button>
          ))}
        </div>
      )}
      {part === "dialogue" && dialogue ? (
        <DialogueBoard key="dialogue" dialogue={dialogue} />
      ) : (
        <SpeakingQuestions
          questions={questions}
          classPlayers={classPlayers}
          onToDialogue={dialogue ? () => setPart("dialogue") : undefined}
        />
      )}
    </StageFrame>
  );
};

const SpeakingQuestions = ({
  questions,
  classPlayers,
  onToDialogue,
}: {
  questions: string[];
  classPlayers: BoardPlayer[];
  onToDialogue?: () => void;
}) => {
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

  useSlideKeys(questionIndex, questions.length - 1, setQuestionIndex);
  const isLast = questionIndex >= questions.length - 1;

  return (
    <>
      <SlideCard emoji="🗣️" label={`Питання ${questionIndex + 1} з ${questions.length}`}>
        <div className="flex items-center justify-center gap-5 py-4">
          <p
            lang="en"
            aria-live="polite"
            className="text-center font-display text-5xl leading-tight font-bold text-balance text-ink"
          >
            {question}
          </p>
          <SpeakButton text={question} large />
        </div>
      </SlideCard>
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
        {isLast && onToDialogue ? (
          <button type="button" onClick={onToDialogue} className={BOARD_BUTTON_PRIMARY}>
            До діалогу 🎭
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setQuestionIndex(Math.min(questionIndex + 1, questions.length - 1))}
            aria-disabled={isLast}
            className={`${BOARD_BUTTON_PRIMARY} aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
          >
            Наступне питання
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
        )}
      </div>
    </>
  );
};

/** The last short task before the «Well done!» slide, which says goodbye. */
const ExitStage = ({ task }: { task: string }) => (
  <StageFrame stage="exit" ribbon="One last task">
    <SlideCard emoji="🚪" label="Перш ніж піти" className="my-auto">
      <div className="flex items-center justify-center gap-5 py-6">
        <p className="text-center font-display text-6xl leading-tight font-bold text-balance text-ink">{task}</p>
        <SpeakButton text={task} large />
      </div>
    </SlideCard>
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
