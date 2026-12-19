"use client";

import { ArrowLeft, Play, Presentation, RotateCcw, Volume2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { KubikPixel, type KubikMood } from "@/components/kubik-pixel";
import { LegendaryReveal } from "@/components/legendary-card";
import { PixelSticker } from "@/components/pixel-sticker";
import { GameBackdrop } from "@/components/game-backdrop";
import { ChunkySelect } from "@/components/ui/chunky-select";
import { lessonCover } from "@/lib/catalog/ready-lessons";
import { useLiveGames } from "@/lib/live-answers";
import { findGame, needsLessonWords, PLAYABLE_GAME_IDS, type GameId } from "@/lib/catalog/games";
import { cn } from "@/lib/cn";
import { isFastHomework } from "@/lib/legendaries";
import { speakEnglish } from "@/lib/speak";
import {
  earnsTreasure,
  isPassed,
  nextSticker,
  scoreOf,
  treasurePraise,
  TREASURE_PASS_SHARE,
  type Sticker,
  type StickerId,
} from "@/lib/stickers";
import { readStudentSession } from "@/lib/student-session";
import {
  addCompletion,
  awardLegendary,
  useIsClient,
  useTeacherState,
  type GameResult,
  type GroupAvatarChoice,
  type Lesson,
} from "@/lib/teacher-store";
import { plural } from "@/lib/plural";
import { parseLessonWords } from "@/lib/word-progress";
import {
  findWordGroup,
  playableWordGroups,
  lessonWordsFor,
  playsWords,
} from "@/lib/word-groups";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "../../../_ui";
import { BoardGame, type BoardPlayer } from "./board-game";
import { ChoiceGame, FlashcardsGame, MemoryGame } from "./games";
import { CrocodileGame, LavaFloorGame, StandSitGame } from "./movement-games";
import {
  ChooseFormGame,
  FindMistakeGame,
  WordOrderGame,
} from "./grammar-games";
import { lessonGrammarTopics, type GrammarTopic } from "@/lib/grammar-bank";
import { isPlayableListening } from "@/lib/listening";
import { FixSentenceGame, GrammarPathGame, TypeFormGame } from "./grammar-practice-games";
import { ListeningGame } from "./listening-game";
import { TeamChestsGame } from "./team-chests-game";
import { lessonStages } from "@/lib/lesson-scenario";
import { LessonOriginBadge } from "@/components/lesson-origin-badge";
import { PhotoHomework } from "./photo-homework";
import { VideoQuizGame } from "./video-game";
import { DragMatchGame } from "./drag-match-game";
import { AliasGame, BuildWordGame, TrueFalseGame, WordBombGame } from "./word-games";
import { WorksheetStep } from "./worksheet-step";
import { isCompleteTask, youtubeIdOf } from "@/lib/video-quiz";
import type { WorksheetResult } from "@/lib/worksheets";
import {
  WriteSentenceGame,
  WriteWordGame,
  type SentenceItem,
} from "./writing-games";

const DEFAULT_ROUNDS = 8;
const GAME_ICONS: Partial<Record<GameId, string>> = {
  flashcards: "🗂️",
  "missing-word": "✏️",
  "word-order": "🧱",
  "find-mistake": "🔍",
  "grammar-path": "🥾",
  "type-form": "🖊️",
  "fix-sentence": "🔧",
  "team-chests": "🧰",
  "listening-story": "📻",
  "write-word": "⌨️",
  "write-sentence": "📝",
  quiz: "❓",
  "listen-and-choose": "🎧",
  "memory-pairs": "🃏",
  "drag-match": "🧲",
  "build-word": "🔤",
  "listen-and-build": "👂",
  "true-false": "✅",
  alias: "💬",
  "word-bomb": "💣",
  "board-race": "🎲",
  "lava-floor": "🌋",
  "stand-sit": "🙋",
  crocodile: "🐊",
  "video-quiz": "🎬",
};
const WORKSHEET_ICON = "📄";
/** Lives outside the component: the handlers that call it run on clicks, not during render. */
const msSince = (start: number) => Date.now() - start;
/** What each grammar game plays. A game whose lesson has no such sentences is skipped. */
const GRAMMAR_ITEMS: Partial<Record<GameId, (topic: GrammarTopic) => number>> = {
  "missing-word": (topic) => topic.choose.length,
  "type-form": (topic) => topic.choose.length,
  "word-order": (topic) => topic.order.length,
  "find-mistake": (topic) => topic.mistakes.length,
  "fix-sentence": (topic) => topic.mistakes.length,
  "grammar-path": (topic) => topic.choose.length + topic.order.length + topic.mistakes.length,
};
const hasGrammarFor = (id: GameId, topics: GrammarTopic[]) => {
  const countOf = GRAMMAR_ITEMS[id];
  return !countOf || topics.some((topic) => countOf(topic) > 0);
};
const KUBIK_RIVAL: BoardPlayer = { id: "kubik", name: "Кубик", bot: true };

export const LessonRunner = () => {
  const { groupId, lessonId } = useParams<{
    groupId: string;
    lessonId: string;
  }>();
  const { lessons, students, completions } = useTeacherState();
  const isClient = useIsClient();
  const [attempt, setAttempt] = useState(0);
  const exit = { href: `/play/${groupId}`, label: "У мій світ" };

  if (!isClient) return null;

  const lesson = lessons.find(
    (item) => item.id === lessonId && item.groupId === groupId,
  );
  const student = students.find(
    (item) => item.id === readStudentSession(groupId),
  );

  if (!lesson || !student) {
    return (
      <RunnerShell exit={exit}>
        <p className="text-center font-display text-2xl font-bold text-ink">
          {lesson
            ? "Спершу обери себе у своєму світі 👋"
            : "Завдання не знайдено."}
        </p>
      </RunnerShell>
    );
  }

  const mine = completions.filter(
    (item) => item.studentId === student.id && isPassed(item),
  );
  const player: Player = {
    studentId: student.id,
    name: student.name,
    avatar: student.avatar,
    owned: mine.map((item) => item.stickerId),
    alreadyPassed: mine.some((item) => item.lessonId === lesson.id),
  };

  return (
    <RunnerShell exit={exit}>
      <Runner
        key={`${lesson.id}-${attempt}`}
        lesson={lesson}
        player={player}
        exit={exit}
        onRestart={() => setAttempt(attempt + 1)}
      />
    </RunnerShell>
  );
};

type Player = {
  studentId: string;
  name: string;
  avatar?: GroupAvatarChoice;
  owned: string[];
  alreadyPassed: boolean;
};
export type Exit = { href: string; label: string };

/** Without a player the lesson runs on the teacher's screen for the whole class: no treasures, nothing saved. */
type RunnerProps = {
  lesson: Lesson;
  player?: Player;
  classPlayers?: BoardPlayer[];
  exit: Exit;
  onRestart: () => void;
};

type Outcome =
  | { kind: "class" }
  | { kind: "treasure"; sticker: Sticker; legendaryId: string | null }
  | { kind: "already-had" }
  | { kind: "try-again" };

export const Runner = ({
  lesson,
  player,
  classPlayers = [],
  exit,
  onRestart,
}: RunnerProps) => {
  const items = parseLessonWords(lesson);
  const grammarTopics = lessonGrammarTopics(lesson);
  // Sentences to write: the grammar topics' own, plus whole sentences among the lesson's words.
  const sentences: SentenceItem[] = [
    ...grammarTopics.flatMap((topic) =>
      topic.order.map((sentence) => ({ sentence, topic: topic.title })),
    ),
    ...items
      .filter((item) => item.term.trim().split(/\s+/).length >= 3)
      .map((item) => ({ sentence: item.term, topic: "Речення уроку" })),
  ];
  const games = lesson.gameIds.filter(
    (id) =>
      PLAYABLE_GAME_IDS.includes(id) &&
      (!player || !findGame(id)?.liveOnly) &&
      hasGrammarFor(id, grammarTopics) &&
      (id !== "write-sentence" || sentences.length > 0) &&
      (id !== "video-quiz" || hasVideo(lesson)) &&
      (id !== "listening-story" || isPlayableListening(lesson.listening)),
  );
  const sheets = lesson.worksheets ?? [];
  const playlist: GameId[] =
    games.length > 0 ? games : sheets.length > 0 ? [] : ["quiz"];
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [gameIndex, setGameIndex] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "class" });
  const [finalResults, setFinalResults] = useState<GameResult[]>([]);
  const results = useRef<GameResult[]>([]);
  const sheetResults = useRef<WorksheetResult[]>([]);
  const [finalSheets, setFinalSheets] = useState<WorksheetResult[]>([]);
  const startedAt = useRef(0);
  // On the class screen the teacher can switch a game to another word topic for this showing only.
  const [topicPicks, setTopicPicks] = useState<Partial<Record<GameId, string>>>(
    {},
  );
  const wordGroups = playableWordGroups(lesson);
  const liveGames = useLiveGames();
  const topicIdFor = (id: GameId) =>
    topicPicks[id] ?? lesson.gameSettings?.[id]?.wordGroupId;

  if (items.length < 2 && playlist.some(needsLessonWords)) {
    return (
      <p className="text-center font-display text-2xl font-bold text-ink">
        У цьому завданні поки замало слів. Скажи вчительці 🙂
      </p>
    );
  }

  // Games come first, then the worksheets: steps past the games are worksheets.
  const stepCount = playlist.length + sheets.length;
  const goOn = () => {
    if (gameIndex + 1 < stepCount) {
      setGameIndex(gameIndex + 1);
      return;
    }
    setOutcome(
      saveResult(
        lesson,
        player,
        results.current,
        sheetResults.current,
        msSince(startedAt.current),
      ),
    );
    setFinalResults(results.current);
    setFinalSheets(sheetResults.current);
    setPhase("done");
  };

  const finishGame = (result: Omit<GameResult, "gameId">) => {
    const gameId = playlist[gameIndex] ?? "quiz";
    results.current = [...results.current, { ...result, gameId }];
    goOn();
  };

  const finishSheet = (result: WorksheetResult) => {
    sheetResults.current = [...sheetResults.current, result];
    goOn();
  };

  if (phase === "intro") {
    return (
      <div className="flex flex-col items-center gap-6">
        <Intro
          lesson={lesson}
          playlist={playlist}
          sheetTitles={sheets.map((sheet) => sheet.title)}
          forClass={!player}
          onStart={() => {
            startedAt.current = Date.now();
            setPhase("play");
          }}
        />
        {player && lessonStages(lesson).length > 0 && (
          <Link
            href={`/play/${lesson.groupId}/slides/${lesson.id}`}
            className={cn(GAME_BUTTON_WHITE, "px-6 py-3 text-xl")}
          >
            <Presentation aria-hidden="true" className="size-6" strokeWidth={2.5} />
            Переглянути презентацію уроку
          </Link>
        )}
        {player && (
          <PhotoHomework lesson={lesson} studentId={player.studentId} />
        )}
      </div>
    );
  }

  const sheet = sheets[gameIndex - playlist.length];
  if (phase === "play" && sheet) {
    return (
      <div className="flex flex-col gap-4">
        <GameRibbon>
          <span aria-hidden="true">{WORKSHEET_ICON}</span>
          {stepCount > 1 && (
            <>
              {gameIndex + 1} з {stepCount} ·{" "}
            </>
          )}
          Воркшіт
        </GameRibbon>
        <WorksheetStep key={sheet.id} sheet={sheet} onFinish={finishSheet} />
      </div>
    );
  }

  if (phase === "play") {
    const gameId = playlist[gameIndex] ?? "quiz";
    const rounds = lesson.gameSettings?.[gameId]?.rounds ?? DEFAULT_ROUNDS;
    const game = findGame(gameId);
    const topicId = topicIdFor(gameId);
    const topic = findWordGroup(lesson, topicId);
    const gameItems = lessonWordsFor(lesson, topicId);
    const gameKey = `${gameId}-${topic?.id ?? "all"}`;
    const canPickTopic =
      !player && wordGroups.length > 1 && Boolean(game && playsWords(game));
    // With "answers from devices" on, the class screen may run this game with the children's devices.
    const LiveGame = !player && liveGames?.supports(gameId) ? liveGames.Game : null;
    return (
      <div className="flex flex-col gap-4">
        <GameRibbon>
          {player ? (
            <>
              <span aria-hidden="true">{GAME_ICONS[gameId]}</span>
              Гра {gameIndex + 1} з {stepCount} ·{" "}
              {findGame(gameId)?.title}
              {topic && game && playsWords(game) && <> · {topic.title}</>}
            </>
          ) : (
            // On the class screen the teacher can jump to any game of the lesson.
            <ChunkySelect
              look="ribbon"
              label="Обрати гру"
              value={String(gameIndex)}
              onChange={(next) => setGameIndex(Number(next))}
              options={playlist.map((id, index) => ({
                value: String(index),
                icon: GAME_ICONS[id],
                label: `Гра ${index + 1} з ${playlist.length} · ${findGame(id)?.title ?? ""}`,
              }))}
            />
          )}
          {canPickTopic && (
            <ChunkySelect
              look="ribbon"
              label="Слова для цієї гри"
              className="ml-1 border-l-2 border-gold-700/40 pl-3"
              value={topic?.id ?? ""}
              onChange={(next) =>
                setTopicPicks((prev) => ({ ...prev, [gameId]: next }))
              }
              options={[
                { value: "", label: `Усі слова (${items.length})` },
                ...wordGroups.map((group) => ({
                  value: group.id,
                  label: `${group.title} (${group.words.length})`,
                })),
              ]}
            />
          )}
        </GameRibbon>
        {LiveGame ? (
          <LiveGame
            key={`live-${gameKey}`}
            gameId={gameId}
            topicId={topicId}
            onFinish={finishGame}
          />
        ) : gameId === "video-quiz" && lesson.video ? (
          <VideoQuizGame
            key={gameKey}
            video={lesson.video}
            onFinish={finishGame}
          />
        ) : gameId === "listening-story" && lesson.listening ? (
          <ListeningGame key={gameKey} listening={lesson.listening} onFinish={finishGame} />
        ) : gameId === "grammar-path" ? (
          <GrammarPathGame
            key={gameKey}
            topics={grammarTopics}
            practice={lesson.grammarPractice}
            onFinish={finishGame}
          />
        ) : gameId === "type-form" ? (
          <TypeFormGame key={gameKey} topics={grammarTopics} rounds={rounds} onFinish={finishGame} />
        ) : gameId === "fix-sentence" ? (
          <FixSentenceGame key={gameKey} topics={grammarTopics} rounds={Math.min(rounds, 8)} onFinish={finishGame} />
        ) : gameId === "team-chests" ? (
          <TeamChestsGame
            key={gameKey}
            items={gameItems}
            topics={grammarTopics}
            rounds={rounds}
            onFinish={finishGame}
          />
        ) : gameId === "board-race" ? (
          <BoardGame
            key={gameKey}
            items={gameItems}
            players={
              player
                ? [
                    {
                      id: player.studentId,
                      name: player.name,
                      avatar: player.avatar,
                    },
                    KUBIK_RIVAL,
                  ]
                : classPlayers.length > 0
                  ? classPlayers
                  : [{ id: "class", name: "Команда" }, KUBIK_RIVAL]
            }
            onFinish={finishGame}
          />
        ) : gameId === "missing-word" ? (
          <ChooseFormGame
            key={gameKey}
            topics={grammarTopics}
            rounds={rounds}
            onFinish={finishGame}
          />
        ) : gameId === "word-order" ? (
          <WordOrderGame
            key={gameKey}
            topics={grammarTopics}
            rounds={Math.min(rounds, 6)}
            onFinish={finishGame}
          />
        ) : gameId === "find-mistake" ? (
          <FindMistakeGame
            key={gameKey}
            topics={grammarTopics}
            rounds={Math.min(rounds, 6)}
            onFinish={finishGame}
          />
        ) : gameId === "write-word" ? (
          <WriteWordGame
            key={gameKey}
            items={gameItems}
            rounds={Math.min(rounds, 8)}
            onFinish={finishGame}
          />
        ) : gameId === "write-sentence" ? (
          <WriteSentenceGame
            key={gameKey}
            sentences={sentences}
            rounds={Math.min(rounds, 6)}
            onFinish={finishGame}
          />
        ) : gameId === "flashcards" ? (
          <FlashcardsGame
            key={gameKey}
            items={gameItems}
            rounds={rounds}
            onFinish={finishGame}
          />
        ) : gameId === "lava-floor" ? (
          <LavaFloorGame
            key={gameKey}
            items={gameItems}
            rounds={rounds}
            secondsPerAnswer={lesson.gameSettings?.[gameId]?.secondsPerAnswer}
            onFinish={finishGame}
          />
        ) : gameId === "crocodile" ? (
          <CrocodileGame
            key={gameKey}
            items={gameItems}
            rounds={rounds}
            onFinish={finishGame}
          />
        ) : gameId === "stand-sit" ? (
          <StandSitGame
            key={gameKey}
            items={gameItems}
            rounds={rounds}
            onFinish={finishGame}
          />
        ) : gameId === "build-word" || gameId === "listen-and-build" ? (
          <BuildWordGame
            key={gameKey}
            items={gameItems}
            rounds={rounds}
            listen={gameId === "listen-and-build"}
            onFinish={finishGame}
          />
        ) : gameId === "true-false" ? (
          <TrueFalseGame key={gameKey} items={gameItems} rounds={rounds} onFinish={finishGame} />
        ) : gameId === "alias" ? (
          <AliasGame key={gameKey} items={gameItems} rounds={rounds} onFinish={finishGame} />
        ) : gameId === "word-bomb" ? (
          <WordBombGame key={gameKey} items={gameItems} rounds={rounds} onFinish={finishGame} />
        ) : gameId === "drag-match" ? (
          <DragMatchGame key={gameKey} items={gameItems} onFinish={finishGame} />
        ) : gameId === "memory-pairs" ? (
          <MemoryGame
            key={gameKey}
            items={gameItems}
            rounds={rounds}
            onFinish={finishGame}
          />
        ) : (
          <ChoiceGame
            key={gameKey}
            items={gameItems}
            rounds={rounds}
            mode={gameId === "listen-and-choose" ? "listen" : "quiz"}
            onFinish={finishGame}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <Done
        outcome={outcome}
        results={[...finalResults, ...finalSheets]}
        exit={exit}
        onRestart={onRestart}
      />
      {player && <PhotoHomework lesson={lesson} studentId={player.studentId} />}
    </div>
  );
};

/**
 * Only a good result earns a treasure (and, for fast homework, a legendary).
 * A weaker try is still saved so the teacher sees it, and the child can play again.
 */
const saveResult = (
  lesson: Lesson,
  player: Player | undefined,
  results: GameResult[],
  worksheets: WorksheetResult[],
  durationMs: number,
): Outcome => {
  if (!player) return { kind: "class" };
  if (player.alreadyPassed) return { kind: "already-had" };
  const base = {
    studentId: player.studentId,
    groupId: lesson.groupId,
    lessonId: lesson.id,
    results,
    worksheets: worksheets.length > 0 ? worksheets : undefined,
    durationMs,
  };
  if (!earnsTreasure([...results, ...worksheets])) {
    addCompletion({ ...base, stickerId: "" });
    return { kind: "try-again" };
  }
  const sticker = nextSticker(player.owned);
  addCompletion({ ...base, stickerId: sticker.id satisfies StickerId });
  const fast =
    lesson.kind === "homework" &&
    isFastHomework(lesson.createdAt, new Date().toISOString(), lesson.dueDate);
  const award = fast
    ? awardLegendary({
        studentId: player.studentId,
        groupId: lesson.groupId,
        reason: "fast-homework",
        lessonId: lesson.id,
      })
    : null;
  return { kind: "treasure", sticker, legendaryId: award?.legendaryId ?? null };
};

export const Bubble = ({
  mood,
  compact = false,
  children,
}: {
  mood: KubikMood;
  /** A smaller Kubik, for screens where the games need the room. */
  compact?: boolean;
  children: ReactNode;
}) => (
  <div className="flex items-end gap-4">
    <KubikPixel
      mood={mood}
      className={`shrink-0 animate-[map-float_2.4s_ease-in-out_infinite] ${compact ? "size-16" : "size-28"}`}
    />
    <p className={`${compact ? "mb-3" : "mb-8"} rounded-[24px] border-[3px] border-b-[6px] border-brand-200 bg-brand-50 px-5 py-3 text-left font-display text-xl font-bold text-ink`}>
      {children}
    </p>
  </div>
);

/** The word topic a game of the lesson plays, for the list of games before the start. */
const topicTitle = (lesson: Lesson, id: GameId) => {
  const game = findGame(id);
  if (!game || !playsWords(game)) return undefined;
  return findWordGroup(lesson, lesson.gameSettings?.[id]?.wordGroupId)?.title;
};

/** The video game needs a YouTube link and at least one finished task. */
const hasVideo = (lesson: Lesson) =>
  Boolean(
    lesson.video &&
    youtubeIdOf(lesson.video.url) &&
    lesson.video.tasks.some(isCompleteTask),
  );

/** "Winter ❄️" → "Winter": on a picture the emoji is not needed. */
const plainTitle = (topic: string) =>
  topic.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").trim() || topic;

type IntroProps = {
  lesson: Lesson;
  playlist: GameId[];
  sheetTitles: string[];
  forClass: boolean;
  onStart: () => void;
};

const Intro = ({
  lesson,
  playlist,
  sheetTitles,
  forClass,
  onStart,
}: IntroProps) => {
  const count = playlist.length + sheetTitles.length;
  const cover = lessonCover(lesson);
  const what =
    sheetTitles.length > 0
      ? plural(count, "завдання", "завдання", "завдань")
      : plural(count, "гра", "гри", "ігор");
  return (
    <div className={`flex flex-col items-center text-center ${forClass ? "gap-3" : "gap-6"}`}>
      <Bubble mood="happy" compact={forClass}>
        {forClass
          ? "Граємо всі разом! 🎉"
          : lesson.kind === "homework"
            ? `Привіт! Твоє домашнє — ${count} ${what}. Пройди ${count === 1 ? (sheetTitles.length > 0 ? "його" : "її") : "їх"} — і отримаєш скарб!`
            : "Привіт! Пройди всі завдання — і отримаєш скарб!"}
      </Bubble>
      {/* On the class screen the topic is one short line: the games need the room. */}
      {forClass ? (
        <p className="flex items-center justify-center gap-3 font-display text-3xl font-bold text-ink">
          {plainTitle(lesson.topic)}
          <LessonOriginBadge lesson={lesson} size="lg" />
        </p>
      ) : (
        <div>
          <p className="font-display text-lg font-bold tracking-wide text-brand-700 uppercase">
            {lesson.kind === "homework" ? "Твоє домашнє" : "Урок"}
          </p>
          {cover ? (
            <div
              className="relative mt-3 flex aspect-[5/2] w-[min(42rem,85vw)] items-center justify-center overflow-hidden rounded-[28px] border-[3px] border-b-8 border-ink/15 bg-cover bg-center"
              style={{ backgroundImage: `url(${cover})` }}
            >
              <h1 className="font-display text-7xl font-bold tracking-wide text-ink [text-shadow:0_2px_0_rgb(255_255_255/0.9),0_0_28px_rgb(255_255_255/0.95)] sm:text-8xl">
                {plainTitle(lesson.topic)}
              </h1>
            </div>
          ) : (
            <h1 className="font-display text-5xl font-bold text-ink">{lesson.topic}</h1>
          )}
        </div>
      )}
      {lesson.note && (
        <p className="max-w-xl rounded-[24px] bg-brand-50 px-6 py-4 text-xl text-ink">
          💬 {lesson.note}
        </p>
      )}
      <h2 className="-mb-2 font-display text-xl font-bold text-ink-muted">
        {forClass
          ? "Сьогодні граємо:"
          : sheetTitles.length > 0
            ? "Тебе чекають:"
            : "Тебе чекають ігри:"}
      </h2>
      {forClass ? (
        <ClassGameTags lesson={lesson} playlist={playlist} sheetTitles={sheetTitles} />
      ) : (
      <ol className="flex w-full justify-center gap-3">
        {playlist.map((id, index) => (
          <li
            key={id}
            className="flex max-w-44 min-w-0 flex-1 basis-0 flex-col items-center gap-1 rounded-[22px] border-[3px] border-b-8 border-ink/10 bg-surface-muted px-2 py-4"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-brand-600 font-display text-lg font-bold text-white">
              {index + 1}
            </span>
            <span aria-hidden="true" className="text-4xl">
              {GAME_ICONS[id] ?? "🎲"}
            </span>
            <span className="text-center font-display text-base leading-tight font-bold text-balance text-ink">
              {findGame(id)?.title}
            </span>
            {topicTitle(lesson, id) && (
              <span className="text-center text-sm leading-tight font-semibold text-balance text-ink-muted">
                {topicTitle(lesson, id)}
              </span>
            )}
          </li>
        ))}
        {sheetTitles.map((title, index) => (
          <li
            key={`sheet-${index}`}
            className="flex max-w-44 min-w-0 flex-1 basis-0 flex-col items-center gap-1 rounded-[22px] border-[3px] border-b-8 border-ink/10 bg-surface-muted px-2 py-4"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-brand-600 font-display text-lg font-bold text-white">
              {playlist.length + index + 1}
            </span>
            <span aria-hidden="true" className="text-4xl">
              {WORKSHEET_ICON}
            </span>
            <span className="text-center font-display text-base leading-tight font-bold text-balance text-ink">
              {title}
            </span>
          </li>
        ))}
      </ol>
      )}
      {!forClass && (
        <p className="rounded-full bg-gold-100 px-5 py-2 text-lg font-bold text-gold-800">
          {`🎁 Скарб — за ${Math.round(TREASURE_PASS_SHARE * 10)} або більше правильних відповідей з 10 з першої спроби`}
        </p>
      )}
      <button
        type="button"
        onClick={onStart}
        autoFocus
        className={`${GAME_BUTTON_PRIMARY} ${forClass ? "px-10 py-3 text-2xl" : "px-12 py-5 text-3xl"}`}
      >
        <Play aria-hidden="true" className="size-8 fill-current" />
        Почати!
      </button>
    </div>
  );
};

/** Pastel tags for the class screen, in turn, after the brand's sticker labels. */
const CLASS_TAG_TONES = [
  "bg-peach-100 text-peach-700",
  "bg-sky-100 text-sky-700",
  "bg-brand-100 text-brand-900",
  "bg-lime-300 text-lime-700",
  "bg-pink-100 text-pink-700",
  "bg-mint-100 text-mint-700",
];
const CLASS_TAG_TILTS = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3", "-rotate-2", "rotate-1"];

/** The class's games as tilted pastel labels stuck on the stamp, each with its number, icon and title. */
const ClassGameTags = ({ lesson, playlist, sheetTitles }: { lesson: Lesson; playlist: GameId[]; sheetTitles: string[] }) => {
  const tags = [
    ...playlist.map((id) => ({
      key: id,
      icon: GAME_ICONS[id] ?? "🎲",
      title: findGame(id)?.title ?? "",
      topic: topicTitle(lesson, id),
    })),
    ...sheetTitles.map((title, index) => ({ key: `sheet-${index}`, icon: WORKSHEET_ICON, title, topic: undefined })),
  ];
  return (
    <ol className="flex max-w-5xl flex-wrap justify-center gap-x-4 gap-y-3">
      {tags.map((tag, index) => (
        <li
          key={tag.key}
          className={`flex items-center gap-3 rounded-[16px] px-5 py-2 shadow-[0_4px_0_rgb(36_27_51/0.16)] ${CLASS_TAG_TONES[index % CLASS_TAG_TONES.length]} ${CLASS_TAG_TILTS[index % CLASS_TAG_TILTS.length]}`}
        >
          <span className="font-display text-lg font-bold opacity-70">{index + 1}</span>
          <span aria-hidden="true" className="text-3xl">
            {tag.icon}
          </span>
          <span className="flex flex-col items-start text-left">
            <span className="font-display text-xl leading-tight font-bold">{tag.title}</span>
            {tag.topic && <span className="text-sm leading-tight font-semibold opacity-80">{tag.topic}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
};

type DoneProps = {
  outcome: Outcome;
  results: { correct: number; total: number }[];
  exit: Exit;
  onRestart: () => void;
};

const Done = ({ outcome, results, exit, onRestart }: DoneProps) => {
  const { correct, total, needed } = scoreOf(results);
  const score = (
    <p className="text-xl text-ink">
      З першого разу правильно:{" "}
      <span className="font-bold tabular-nums">
        ⭐ {correct} з {total}
      </span>
    </p>
  );
  const again = (
    <button
      type="button"
      onClick={onRestart}
      className={cn(GAME_BUTTON_WHITE, "px-8 py-4 text-2xl")}
    >
      <RotateCcw aria-hidden="true" className="size-6" strokeWidth={2.5} />
      Ще раз
    </button>
  );
  const back = (primary: boolean) => (
    <Link
      href={exit.href}
      className={cn(
        primary ? GAME_BUTTON_PRIMARY : GAME_BUTTON_WHITE,
        "px-8 py-4 text-2xl",
      )}
    >
      {exit.label}
    </Link>
  );

  if (outcome.kind === "try-again") {
    return (
      <div className="flex flex-col items-center gap-5 text-center">
        <Bubble mood="oops">Майже вийшло! 💪</Bubble>
        <h1 className="font-display text-4xl font-bold text-ink">
          Спробуй ще раз — у тебе вийде!
        </h1>
        {score}
        <p className="text-lg text-ink-muted">
          Для скарбу треба {needed} або більше з {total}. Повтори слова й зіграй
          ще раз.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            autoFocus
            className={cn(GAME_BUTTON_PRIMARY, "px-10 py-4 text-2xl")}
          >
            <RotateCcw
              aria-hidden="true"
              className="size-6"
              strokeWidth={2.5}
            />
            Ще раз!
          </button>
          {back(false)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <h1 className="font-display text-5xl font-bold text-ink">
        {outcome.kind === "class" ? "Урок пройдено! 🎉" : "Ура! Усе вийшло! 🎉"}
      </h1>
      {outcome.kind === "treasure" && (
        <div className="flex flex-wrap items-start justify-center gap-5">
          <TreasureReveal sticker={outcome.sticker} />
          {outcome.legendaryId && (
            <LegendaryReveal
              legendaryId={outcome.legendaryId}
              reason="Домашнє за 2 дні — тримай легендарку!"
            />
          )}
        </div>
      )}
      {outcome.kind === "already-had" && (
        <p className="text-xl text-ink-muted">
          Скарб за це завдання в тебе вже є. Грай ще, щоб тренуватися!
        </p>
      )}
      {outcome.kind === "class" && (
        <Bubble mood="happy">Ви всі молодці! 🙌</Bubble>
      )}
      {score}
      <div className="flex flex-wrap justify-center gap-3">
        {outcome.kind === "class" && again}
        {back(true)}
      </div>
    </div>
  );
};

/** The treasure pops up with its praise. It stays quiet unless the child taps 🔊: lessons are often online, with everyone talking. */
const TreasureReveal = ({ sticker }: { sticker: Sticker }) => {
  const praise = treasurePraise(sticker);
  return (
    <div className="flex flex-col items-center gap-3 rounded-[32px] border-[3px] border-b-8 border-lime-700/30 bg-lime-100 px-10 py-6">
      <p className="font-display text-lg font-bold text-lime-700">
        New treasure! · Новий скарб!
      </p>
      <PixelSticker
        sticker={sticker}
        className="mt-8 size-36 animate-[bounce_1s_ease-in-out_2]"
      />
      <div className="flex items-center gap-3">
        <p lang="en" className="font-display text-3xl font-bold text-ink">
          {praise.en}
        </p>
        <button
          type="button"
          onClick={() => speakEnglish(praise.en)}
          aria-label="Послухати"
          className="flex size-11 shrink-0 items-center justify-center rounded-[12px] border-2 border-b-4 border-sky-700/30 bg-sky-100 text-sky-700 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5"
        >
          <Volume2 aria-hidden="true" className="size-6" strokeWidth={2.25} />
        </button>
      </div>
      <p className="text-lg text-ink-muted">
        {praise.uk} Уже в «Моїх скарбах».
      </p>
    </div>
  );
};

/**
 * The game sits on a white winter card with a snow cap, over the snowy backdrop. The card stays at the top of the
 * screen, so it doesn't jump up and down when a question is taller or shorter than the one before.
 */
export const RunnerShell = ({
  exit,
  toolbar,
  children,
}: {
  exit: Exit;
  /** Controls next to the exit button, e.g. the lesson stages on the class screen. */
  toolbar?: ReactNode;
  children: ReactNode;
}) => (
  <main className="flex min-h-screen flex-col p-6 pb-32">
    <GameBackdrop />
    <div className="mb-10 flex flex-wrap items-center gap-4">
      <Link
        href={exit.href}
        className={`${GAME_BUTTON_WHITE} w-max shrink-0 px-5 py-2.5 text-lg`}
      >
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
        {exit.label}
      </Link>
      {toolbar}
    </div>
    <div className="relative mx-auto w-full max-w-[1180px] rounded-[32px] border-2 border-white/70 bg-surface-card px-8 pt-12 pb-8 shadow-[0_24px_40px_rgb(20_40_90/0.22)]">
      <SnowCap />
      <div className="relative">{children}</div>
    </div>
  </main>
);

/** Snow lying on the top edge of the game card. */
const SnowCap = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 1000 40"
    preserveAspectRatio="none"
    className="pointer-events-none absolute inset-x-3 -top-4 h-9 w-[calc(100%-1.5rem)] drop-shadow-[0_3px_0_rgb(20_40_90/0.08)]"
  >
    <path
      d="M0 30 C 40 6, 90 4, 130 18 C 170 32, 210 8, 260 10 C 320 12, 340 30, 400 22 C 460 14, 480 2, 540 8 C 600 14, 620 30, 690 24 C 750 18, 770 4, 830 8 C 890 12, 920 28, 960 20 C 980 16, 995 22, 1000 30 L1000 40 L0 40 Z"
      fill="white"
    />
  </svg>
);

/** The game's name (and its word topic) above the game; long names wrap instead of running out of the card. */
export const GameRibbon = ({ children }: { children: ReactNode }) => (
  <div className="relative z-30 mx-auto -mt-4 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-[16px] border-[3px] border-b-[6px] border-gold-700 bg-gold-100 px-5 py-1.5 text-center font-display text-xl font-bold text-gold-800 has-focus-visible:shadow-focus">
    {children}
  </div>
);
