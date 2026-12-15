"use client";

import { Check, Timer, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GAME_BUTTON_LIME, GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "@/app/play/_ui";
import type { BoardPlayer } from "@/app/play/[groupId]/lesson/[lessonId]/board-game";
import {
  AnswerTile,
  buildQuestions,
  Hud,
  KubikSays,
  shuffle,
  type TileState,
  type WordItem,
} from "@/app/play/[groupId]/lesson/[lessonId]/games";
import {
  GapSentence,
  pickItems,
} from "@/app/play/[groupId]/lesson/[lessonId]/grammar-games";
import { WordPrompt } from "@/app/play/[groupId]/lesson/[lessonId]/movement-games";
import { GroupAvatar } from "@/components/group-avatar";
import { cn } from "@/lib/cn";
import { lessonGrammarTopics, sentenceWords } from "@/lib/grammar-bank";
import {
  type LiveMessage,
  type LiveQuestion,
  type LiveQuestionKind,
  type LiveStatus,
} from "@/lib/live-room";
import { speakEnglish } from "@/lib/speak";
import { addPractice, type GameResult, type Lesson } from "@/lib/teacher-store";
import { matchesAnswer } from "@/lib/video-quiz";
import { lessonWordsFor } from "@/lib/word-groups";
import type { ClassRoom } from "./class-room";

const DEFAULT_ROUNDS = 8;
const DEFAULT_LAVA_SECONDS = 10;
const LAVA_TICK_MS = 100;
/** Lava starts low and climbs up to the blocks as the time runs out (share of the scene), as in the homework game. */
const LAVA_START = 0.14;
const LAVA_END = 0.46;

/** «Підлога — лава» asks the other way round: the English word, its Ukrainian translations to choose. */
const flipWord = (item: WordItem): WordItem => ({ term: item.translation, translation: item.term });

/**
 * The target's term is always the right answer. «Обери форму»: its translation is the sentence;
 * «Напиши слово»: the Ukrainian word; «Збери речення»: the term is the sentence, the options its words.
 */
type Question = { target: WordItem; options: WordItem[] };
type Phase = "ask" | "reveal" | "done";
/** Per question: which word each child picked. */
type Answers = Record<number, Record<string, string>>;

type LiveQuizProps = {
  lesson: Lesson;
  classPlayers: BoardPlayer[];
  room: ClassRoom;
  kind: LiveQuestionKind;
  /** The word topic the lesson's game plays (undefined: all words). */
  topicId?: string;
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

const toLiveQuestion = (
  game: string,
  question: Question,
  round: number,
  total: number,
  kind: LiveQuestionKind,
): LiveQuestion => ({
  game,
  round,
  total,
  kind,
  prompt: kind === "listen" || kind === "order" ? "" : question.target.translation,
  typed: kind === "write" || kind === "sentence" ? true : undefined,
  say: kind === "listen" ? question.target.term : undefined,
  options: question.options.map((option) => option.term),
});

/** «Обери форму»: the lesson's gap sentences, each with its right form and the wrong ones. */
const formQuestions = (lesson: Lesson, rounds: number): Question[] =>
  pickItems(lessonGrammarTopics(lesson), (topic) => topic.choose, rounds).map(({ item }) => ({
    target: { term: item.answer, translation: item.sentence },
    options: shuffle([item.answer, ...item.wrong]).map((term) => ({ term, translation: "" })),
  }));

/** «Збери речення»: the lesson's sentences, their words shuffled. */
const orderQuestions = (lesson: Lesson, rounds: number): Question[] =>
  pickItems(lessonGrammarTopics(lesson), (topic) => topic.order, rounds).map(({ item }) => ({
    target: { term: item, translation: "" },
    options: shuffle(sentenceWords(item)).map((term) => ({ term, translation: "" })),
  }));

/**
 * «Напиши речення»: the grammar topics' sentences and whole sentences among the lesson's words,
 * as in the homework game; the prompt shows the sentence's words scattered.
 */
const sentenceQuestions = (lesson: Lesson, words: WordItem[], rounds: number): Question[] => {
  const sentences = [
    ...lessonGrammarTopics(lesson).flatMap((topic) => topic.order),
    ...words.map((word) => word.term).filter((term) => term.trim().split(/\s+/).length >= 3),
  ];
  return shuffle([...new Set(sentences)])
    .slice(0, rounds)
    .map((sentence) => ({
      // The full stop would show which word comes last, so the scattered words go without it.
      target: {
        term: sentence,
        translation: shuffle(sentenceWords(sentence).map((word) => word.replace(/[.!?]+$/, ""))).join(" · "),
      },
      options: [],
    }));
};

/** Typed and built answers count with small differences (capitals, the full stop, "I'm"). */
const isTyped = (kind: LiveQuestionKind) => kind === "write" || kind === "order" || kind === "sentence";

const isRightChoice = (kind: LiveQuestionKind, choice: string, answer: string) =>
  isTyped(kind) ? matchesAnswer(choice, answer) : choice === answer;

const SETTINGS_GAME = {
  quiz: "quiz",
  listen: "listen-and-choose",
  form: "missing-word",
  write: "write-word",
  order: "word-order",
  sentence: "write-sentence",
  lava: "lava-floor",
  match: "drag-match",
} as const;

/**
 * The lesson's quiz (or "listen and choose", «Обери форму», «Напиши слово», «Збери речення») with answers from the children's devices: the class
 * screen asks, each child answers on their own device. The teacher sees who answered and, after
 * "Показати відповідь", what each child picked; the class shares one team score.
 * At the end every child's words and mistakes go to their profile.
 */
/** Lava options are translations: two words with the same translation would give two "right" tiles. */
const uniqueTranslations = <T extends { translation: string }>(items: T[]) =>
  items.filter((item, index) => items.findIndex((other) => other.translation === item.translation) === index);

/** A way on when the game has nothing to play: no dead end on the class screen. */
export const SkipGameButton = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="rounded-full border-2 border-line-strong bg-surface-card px-5 py-2.5 text-lg font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
  >
    Далі →
  </button>
);

export const LiveQuiz = ({ lesson, classPlayers, room, kind, topicId, onFinish }: LiveQuizProps) => {
  const isForm = kind === "form";
  // Grammar sentences, not words: their answers don't go to the children's word lists.
  const isGrammar = kind === "form" || kind === "order" || kind === "sentence";
  const words = lessonWordsFor(lesson, topicId);
  const isLava = kind === "lava";
  /** The lava and «Перетягни до перекладу» ask the other way round: English word, Ukrainian answers. */
  const isFlipped = isLava || kind === "match";
  const usable =
    kind === "quiz" || kind === "write" || isFlipped ? words.filter((word) => word.translation) : words;
  /** The English word a question practises: when flipped it sits in the translation (see flipWord). */
  const wordOf = (item: Question) => (isFlipped ? item.target.translation : item.target.term);
  const lavaSeconds = Math.max(
    3,
    lesson.gameSettings?.["lava-floor"]?.secondsPerAnswer ?? DEFAULT_LAVA_SECONDS,
  );
  const rounds = lesson.gameSettings?.[SETTINGS_GAME[kind]]?.rounds ?? DEFAULT_ROUNDS;
  const isRight = (choice: string | undefined, answer: string) =>
    choice !== undefined && isRightChoice(kind, choice, answer);
  const newGame = () => ({
    id: crypto.randomUUID().slice(0, 8),
    questions: isForm
      ? formQuestions(lesson, rounds)
      : kind === "order"
        ? orderQuestions(lesson, Math.min(rounds, 6))
        : kind === "sentence"
          ? sentenceQuestions(lesson, words, Math.min(rounds, 6))
        : kind === "write"
          ? shuffle(usable)
              .slice(0, Math.min(rounds, 8))
              .map((target) => ({ target, options: [] }))
          : isFlipped
            ? buildQuestions(uniqueTranslations(usable), Math.min(rounds, usable.length * 2)).map((item) => ({
                target: flipWord(item.target),
                options: item.options.map(flipWord),
              }))
            : buildQuestions(usable, Math.min(rounds, usable.length * 2)),
  });
  const [game, setGame] = useState(newGame);
  const { questions } = game;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answers>({});
  const savedFor = useRef<string | null>(null);

  const question = questions[index];
  const liveQuestion = question && toLiveQuestion(game.id, question, index + 1, questions.length, kind);
  const message: LiveMessage =
    (phase === "ask" || phase === "reveal") && liveQuestion && question
      ? phase === "ask"
        ? { type: "question", question: liveQuestion }
        : {
            type: "reveal",
            question: liveQuestion,
            correct: question.target.term,
            accepted: isTyped(kind) ? question.target.term : undefined,
          }
      : { type: "waiting" };
  const messageKey = JSON.stringify(message);
  const { show, onAnswer } = room;

  useEffect(() => {
    show(JSON.parse(messageKey) as LiveMessage);
  }, [show, messageKey]);

  // Leaving the game mid-way (another game picked): the devices stop showing the old question.
  useEffect(() => () => show({ type: "waiting" }), [show]);

  // Answers count only for the question on screen; a child may change theirs until the answer is shown.
  const asking = phase === "ask" && liveQuestion ? liveQuestion : null;
  const askingKey = asking ? JSON.stringify(asking) : "";
  useEffect(() => {
    if (!askingKey) return;
    const now = JSON.parse(askingKey) as LiveQuestion;
    return onAnswer((incoming) => {
      if (incoming.game !== now.game || incoming.round !== now.round) return;
      const choosesOption = now.kind !== "write" && now.kind !== "order" && now.kind !== "sentence";
      if (choosesOption && !now.options.includes(incoming.choice)) return;
      setAnswers((all) => {
        const round = all[now.round - 1] ?? {};
        return { ...all, [now.round - 1]: { ...round, [incoming.studentId]: incoming.choice } };
      });
    });
  }, [onAnswer, askingKey]);

  useEffect(() => {
    if (phase !== "ask" || (kind !== "listen" && !isLava) || !question) return;
    const timer = window.setTimeout(() => speakEnglish(wordOf(question)), 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- wordOf only depends on kind
  }, [phase, kind, isLava, question]);

  // The lava's clock: it runs while the children choose; when the time is up the answer shows.
  const [lavaElapsedMs, setLavaElapsedMs] = useState(0);
  useEffect(() => {
    if (!isLava || phase !== "ask") return;
    const startedAt = Date.now();
    const limitMs = lavaSeconds * 1000;
    const timer = window.setInterval(() => {
      const elapsed = Math.min(limitMs, Date.now() - startedAt);
      setLavaElapsedMs(elapsed);
      if (elapsed >= limitMs) setPhase("reveal");
    }, LAVA_TICK_MS);
    return () => {
      window.clearInterval(timer);
      setLavaElapsedMs(0);
    };
  }, [isLava, phase, index, lavaSeconds]);

  // Every child's words and mistakes go to their profile once, when the game is over.
  useEffect(() => {
    if (phase !== "done" || savedFor.current === game.id) return;
    savedFor.current = game.id;
    if (isGrammar) return;
    classPlayers.forEach((player) => {
      const asked = questions.filter((_, round) => answers[round]?.[player.id]);
      if (asked.length === 0) return;
      const mistakes = asked
        .filter((item) => !isRight(answers[questions.indexOf(item)]?.[player.id], item.target.term))
        .map(wordOf);
      addPractice({
        studentId: player.id,
        groupId: lesson.groupId,
        lessonId: lesson.id,
        source: "live",
        words: [...new Set(asked.map(wordOf))],
        mistakes: [...new Set(mistakes)],
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isRight only depends on kind
  }, [phase, game.id, isGrammar, kind, classPlayers, questions, answers, lesson.groupId, lesson.id]);

  // Stars count only once the answer is shown, so the screen doesn't give it away.
  const shownUpTo = phase === "ask" ? index : index + 1;
  const rightAnswers = questions.slice(0, shownUpTo).reduce(
    (sum, item, round) =>
      sum +
      Object.values(answers[round] ?? {}).filter((choice) => isRight(choice, item.target.term)).length,
    0,
  );
  const allAnswers = questions
    .slice(0, shownUpTo)
    .reduce((sum, _, round) => sum + Object.keys(answers[round] ?? {}).length, 0);

  if (isGrammar || kind === "write" ? questions.length === 0 : usable.length < 2) {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-center font-display text-2xl font-bold text-ink">
          {isGrammar
            ? "У цьому уроці немає речень для цієї гри."
            : "У цій темі замало слів із перекладом для гри."}
        </p>
        <SkipGameButton onClick={() => onFinish({ correct: 0, total: 0, mistakes: [] })} />
      </div>
    );
  }

  if (phase === "done" || !question) {
    return (
      <Summary
        questions={questions}
        answers={answers}
        classPlayers={classPlayers}
        teamScore={rightAnswers}
        isRight={isRight}
        onAgain={() => {
          setGame(newGame());
          setAnswers({});
          setIndex(0);
          setPhase("ask");
        }}
        onNext={() =>
          onFinish({
            correct: rightAnswers,
            total: allAnswers,
            mistakes: [],
          })
        }
      />
    );
  }

  const roundAnswers = answers[index] ?? {};
  const answeredCount = classPlayers.filter((player) => roundAnswers[player.id]).length;
  const revealed = phase === "reveal";
  const tileState = (term: string): TileState => {
    if (!revealed) return "idle";
    return term === question.target.term ? "reveal" : "faded";
  };
  const last = index + 1 >= questions.length;

  return (
    <div className="flex flex-col items-center gap-5">
      <Hud current={index + 1} total={questions.length} stars={rightAnswers} streak={0} />
      {isLava ? (
        <LiveLavaStage
          word={question.target.translation}
          options={question.options.map((option) => option.term)}
          answer={question.target.term}
          revealed={revealed}
          share={revealed ? 1 : lavaElapsedMs / (lavaSeconds * 1000)}
          secondsLeft={Math.ceil(lavaSeconds - lavaElapsedMs / 1000)}
        />
      ) : (
      <KubikSays mood={revealed ? "happy" : "idle"}>
        {isForm ? (
          <>
            <p className="text-lg font-bold text-ink-muted">Обери правильне слово на своєму пристрої</p>
            <GapSentence
              item={{ sentence: question.target.translation, answer: question.target.term, wrong: [] }}
              filled={revealed ? question.target.term : null}
            />
          </>
        ) : kind === "write" ? (
          <>
            <p className="text-lg font-bold text-ink-muted">Напиши англійською на своєму пристрої</p>
            <p className="mt-1 font-display text-5xl font-bold text-ink">{question.target.translation}</p>
          </>
        ) : kind === "sentence" ? (
          <>
            <p className="text-lg font-bold text-ink-muted">Напиши речення на своєму пристрої</p>
            <p lang="en" className="mt-1 font-display text-4xl font-bold text-ink">
              {revealed ? question.target.term : question.target.translation}
            </p>
          </>
        ) : kind === "order" ? (
          <>
            <p className="text-lg font-bold text-ink-muted">Збери речення на своєму пристрої</p>
            {revealed && (
              <p lang="en" className="mt-1 font-display text-4xl font-bold text-ink">
                {question.target.term}
              </p>
            )}
          </>
        ) : kind === "match" ? (
          <>
            <p className="text-lg font-bold text-ink-muted">Знайди переклад на своєму пристрої</p>
            <p lang="en" className="mt-1 font-display text-5xl font-bold text-ink">{question.target.translation}</p>
          </>
        ) : kind === "quiz" ? (
          <>
            <p className="text-lg font-bold text-ink-muted">Як це англійською? Відповідайте на своїх пристроях</p>
            <p className="mt-1 font-display text-5xl font-bold text-ink">{question.target.translation}</p>
          </>
        ) : (
          <div className="flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => speakEnglish(question.target.term)}
              aria-label="Послухати ще раз"
              className="flex size-24 shrink-0 items-center justify-center rounded-full border-[3px] border-b-8 border-sky-700/40 bg-sky-100 text-sky-700 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus active:scale-95"
            >
              <Volume2 aria-hidden="true" className="size-12" strokeWidth={2.25} />
            </button>
            <p className="font-display text-3xl font-bold text-ink">Послухай і обери на своєму пристрої!</p>
          </div>
        )}
      </KubikSays>
      )}
      {kind === "order" && !revealed && (
        <ul aria-label="Слова речення" lang="en" className="flex w-full max-w-2xl flex-wrap justify-center gap-3">
          {question.options.map((option, optionIndex) => (
            <li
              key={`${option.term}-${optionIndex}`}
              className="rounded-[16px] border-[3px] border-b-[6px] border-ink/15 bg-surface-card px-4 py-2 font-display text-2xl font-bold text-ink"
            >
              {option.term}
            </li>
          ))}
        </ul>
      )}
      <div className={cn("grid w-full max-w-2xl gap-4", isForm ? "grid-cols-3" : "grid-cols-2")}>
        {(kind === "order" || isLava ? [] : question.options).map((option, optionIndex) => (
          <AnswerTile
            key={option.term}
            index={optionIndex}
            label={option.term}
            disabled
            onClick={() => {}}
            state={tileState(option.term)}
          />
        ))}
      </div>

      <ul aria-label="Хто відповів" className="flex w-full max-w-2xl flex-wrap justify-center gap-3">
        {classPlayers.map((player) => (
          <PlayerAnswer
            key={player.id}
            player={player}
            choice={roundAnswers[player.id]}
            correct={question.target.term}
            revealed={revealed}
            isRight={isRight(roundAnswers[player.id], question.target.term)}
          />
        ))}
      </ul>

      <div className="flex w-full max-w-2xl flex-wrap items-center justify-between gap-4">
        <p role="status" className="font-display text-2xl font-bold text-ink">
          {revealed
            ? `Правильно: ${question.target.term}`
            : `Відповіли ${answeredCount} з ${classPlayers.length}`}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setPhase("done")}
            className={cn(GAME_BUTTON_WHITE, "px-5 py-3 text-lg")}
          >
            Завершити
          </button>
          {revealed ? (
            <button
              type="button"
              onClick={() => {
                if (last) {
                  setPhase("done");
                  return;
                }
                setIndex(index + 1);
                setPhase("ask");
              }}
              className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-xl")}
            >
              {last ? "Підсумок" : "Далі"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPhase("reveal")}
              className={cn(GAME_BUTTON_LIME, "px-8 py-3 text-xl")}
            >
              Показати відповідь
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * «Підлога — лава» on the class screen while the children answer on their devices: the word with its
 * photo, the clock, the lava rising under the blocks; when the time is up the right block lights up.
 */
const LiveLavaStage = ({
  word,
  options,
  answer,
  revealed,
  share,
  secondsLeft,
}: {
  word: string;
  options: string[];
  answer: string;
  revealed: boolean;
  /** How much of the time has passed, 0…1. */
  share: number;
  secondsLeft: number;
}) => (
  <>
    <WordPrompt term={word} compact />
    <p className="text-lg font-bold text-ink-muted">Обери переклад на своєму пристрої, поки лава не піднялася!</p>
    <div className="flex w-full max-w-2xl items-center gap-3">
      <Timer aria-hidden="true" className="size-6 shrink-0 text-peach-700" strokeWidth={2.5} />
      <span
        aria-hidden="true"
        className="h-4 flex-1 overflow-hidden rounded-full border-2 border-peach-700/40 bg-surface-muted"
      >
        <span
          className="block h-full rounded-full bg-lava-400 transition-[width] duration-100 ease-linear motion-reduce:transition-none"
          style={{ width: `${Math.max(0, 100 - share * 100)}%` }}
        />
      </span>
      <p className="w-28 shrink-0 text-right font-display text-xl font-bold text-ink tabular-nums">
        <span className="sr-only">Залишилось секунд: </span>
        {revealed ? "—" : `${Math.max(0, secondsLeft)} с`}
      </p>
    </div>
    <div className="relative h-72 w-full max-w-2xl overflow-hidden rounded-[28px] border-[3px] border-b-[8px] border-peach-700/40 bg-sky-100">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#fdba74_0%,#fb923c_35%,#ea580c_100%)] transition-[height] duration-100 ease-linear motion-reduce:transition-none"
        style={{ height: `${(LAVA_START + (LAVA_END - LAVA_START) * share) * 100}%` }}
      >
        <span className="absolute inset-x-0 top-0 h-2 animate-pulse bg-gold-100/70 motion-reduce:animate-none" />
      </span>
      <ul className="absolute inset-x-4 top-1/2 grid -translate-y-1/2 grid-cols-2 gap-x-4 gap-y-10 sm:inset-x-6 sm:grid-cols-4 sm:gap-y-4">
        {options.map((option) => {
          const right = revealed && option === answer;
          return (
            <li
              key={option}
              className={cn(
                "relative flex min-h-20 items-center justify-center overflow-hidden rounded-[16px] border-4 border-b-[10px] px-2 pt-4 pb-2 text-center font-display text-xl font-bold text-ink transition-[transform,opacity] duration-300 motion-reduce:transition-none",
                right
                  ? "scale-105 border-lime-700/50 bg-lime-300"
                  : "border-[#7a5230]/50 bg-[#f3e3cf]",
                revealed && !right && "opacity-50",
              )}
            >
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-3 bg-lime-700/70" />
              {option}
            </li>
          );
        })}
      </ul>
    </div>
  </>
);

export const PlayerAnswer = ({
  player,
  choice,
  correct,
  revealed,
  isRight,
}: {
  player: BoardPlayer;
  choice?: string;
  correct: string;
  revealed: boolean;
  /** For typed answers, where several spellings count. */
  isRight?: boolean;
}) => {
  const right = isRight ?? choice === correct;
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-[18px] border-[3px] border-b-[6px] py-2 pr-4 pl-2",
        !revealed || !choice
          ? "border-ink/15 bg-surface-card"
          : right
            ? "border-lime-700/50 bg-lime-100"
            : "border-peach-700/40 bg-peach-100",
      )}
    >
      <GroupAvatar avatar={player.avatar} size="sm" />
      <span className="flex flex-col">
        <span className="font-display text-lg font-bold text-ink">{player.name}</span>
        <span className="text-sm font-bold text-ink-muted">
          {!choice ? (
            revealed ? "Без відповіді" : "Думає…"
          ) : !revealed ? (
            <span className="inline-flex items-center gap-1 text-lime-700">
              <Check aria-hidden="true" className="size-4" strokeWidth={3} />
              Є відповідь
            </span>
          ) : (
            <span className={cn("inline-flex items-center gap-1", right ? "text-lime-700" : "text-peach-700")}>
              {right ? (
                <Check aria-hidden="true" className="size-4" strokeWidth={3} />
              ) : (
                <X aria-hidden="true" className="size-4" strokeWidth={3} />
              )}
              <span className="sr-only">{right ? "Правильно:" : "Помилка:"}</span>
              <span lang="en">{choice}</span>
            </span>
          )}
        </span>
      </span>
    </li>
  );
};

export const STATUS_TEXT: Record<LiveStatus, string> = {
  connecting: "З’єднуємося…",
  ready: "Кімната відкрита",
  error: "Немає з’єднання. Перевірте інтернет і відкрийте ще раз.",
};

const Summary = ({
  questions,
  answers,
  classPlayers,
  teamScore,
  isRight,
  onAgain,
  onNext,
}: {
  questions: Question[];
  answers: Answers;
  classPlayers: BoardPlayer[];
  teamScore: number;
  isRight: (choice: string | undefined, answer: string) => boolean;
  onAgain: () => void;
  onNext: () => void;
}) => (
  <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
    <h2 className="font-display text-4xl font-bold text-ink">Команда: {teamScore} ⭐</h2>
    <ul className="flex w-full flex-col gap-3 text-left">
      {classPlayers.map((player) => {
        const mine = questions
          .map((item, round) => ({ item, choice: answers[round]?.[player.id] }))
          .filter((entry) => entry.choice);
        const wrong = mine.filter((entry) => !isRight(entry.choice, entry.item.target.term));
        return (
          <li key={player.id} className="flex items-center gap-4 rounded-[18px] border-[3px] border-b-[6px] border-ink/15 bg-surface-card p-3">
            <GroupAvatar avatar={player.avatar} size="md" />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-xl font-bold text-ink">{player.name}</span>
              <span className="block text-ink-muted">
                {mine.length === 0
                  ? "Не відповідали"
                  : `Правильно ${mine.length - wrong.length} з ${mine.length}`}
                {wrong.length > 0 && (
                  <>
                    {" · плутали: "}
                    <span lang="en">{[...new Set(wrong.map((entry) => entry.item.target.term))].join(", ")}</span>
                  </>
                )}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
    <p className="text-ink-muted">Слова й помилки збережено в профілі кожної дитини.</p>
    <div className="flex gap-3">
      <button type="button" onClick={onAgain} className={cn(GAME_BUTTON_WHITE, "px-6 py-4 text-xl")}>
        Ще раз
      </button>
      <button type="button" onClick={onNext} autoFocus className={cn(GAME_BUTTON_PRIMARY, "px-8 py-4 text-xl")}>
        Далі
      </button>
    </div>
  </div>
);
