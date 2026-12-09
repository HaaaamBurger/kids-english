"use client";

import { Check, Volume2, X } from "lucide-react";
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
  typed: kind === "write" ? true : undefined,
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

/** Typed and built answers count with small differences (capitals, the full stop, "I'm"). */
const isRightChoice = (kind: LiveQuestionKind, choice: string, answer: string) =>
  kind === "write" || kind === "order" ? matchesAnswer(choice, answer) : choice === answer;

const SETTINGS_GAME = {
  quiz: "quiz",
  listen: "quiz",
  form: "missing-word",
  write: "write-word",
  order: "word-order",
} as const;

/**
 * The lesson's quiz (or "listen and choose", «Обери форму», «Напиши слово», «Збери речення») with answers from the children's devices: the class
 * screen asks, each child answers on their own device. The teacher sees who answered and, after
 * "Показати відповідь", what each child picked; the class shares one team score.
 * At the end every child's words and mistakes go to their profile.
 */
export const LiveQuiz = ({ lesson, classPlayers, room, kind, topicId, onFinish }: LiveQuizProps) => {
  const isForm = kind === "form";
  // Grammar sentences, not words: their answers don't go to the children's word lists.
  const isGrammar = kind === "form" || kind === "order";
  const words = lessonWordsFor(lesson, topicId);
  const usable =
    kind === "quiz" || kind === "write" ? words.filter((word) => word.translation) : words;
  const rounds = lesson.gameSettings?.[SETTINGS_GAME[kind]]?.rounds ?? DEFAULT_ROUNDS;
  const isRight = (choice: string | undefined, answer: string) =>
    choice !== undefined && isRightChoice(kind, choice, answer);
  const newGame = () => ({
    id: crypto.randomUUID().slice(0, 8),
    questions: isForm
      ? formQuestions(lesson, rounds)
      : kind === "order"
        ? orderQuestions(lesson, Math.min(rounds, 6))
        : kind === "write"
          ? shuffle(usable)
              .slice(0, Math.min(rounds, 8))
              .map((target) => ({ target, options: [] }))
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
            accepted: kind === "write" || kind === "order" ? question.target.term : undefined,
          }
      : { type: "waiting" };
  const messageKey = JSON.stringify(message);
  const { show, onAnswer } = room;

  useEffect(() => {
    show(JSON.parse(messageKey) as LiveMessage);
  }, [show, messageKey]);

  // Answers count only for the question on screen, once per child.
  const asking = phase === "ask" && liveQuestion ? liveQuestion : null;
  const askingKey = asking ? JSON.stringify(asking) : "";
  useEffect(() => {
    if (!askingKey) return;
    const now = JSON.parse(askingKey) as LiveQuestion;
    return onAnswer((incoming) => {
      if (incoming.game !== now.game || incoming.round !== now.round) return;
      const choosesOption = now.kind !== "write" && now.kind !== "order";
      if (choosesOption && !now.options.includes(incoming.choice)) return;
      setAnswers((all) => {
        const round = all[now.round - 1] ?? {};
        if (round[incoming.studentId]) return all;
        return { ...all, [now.round - 1]: { ...round, [incoming.studentId]: incoming.choice } };
      });
    });
  }, [onAnswer, askingKey]);

  useEffect(() => {
    if (phase !== "ask" || kind !== "listen" || !question) return;
    const timer = window.setTimeout(() => speakEnglish(question.target.term), 300);
    return () => window.clearTimeout(timer);
  }, [phase, kind, question]);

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
        .map((item) => item.target.term);
      addPractice({
        studentId: player.id,
        groupId: lesson.groupId,
        lessonId: lesson.id,
        source: "live",
        words: [...new Set(asked.map((item) => item.target.term))],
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
      <p className="text-center font-display text-2xl font-bold text-ink">
        {isGrammar
          ? "У цьому уроці немає речень для цієї гри."
          : "У цій темі замало слів із перекладом для гри."}
      </p>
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
        ) : kind === "order" ? (
          <>
            <p className="text-lg font-bold text-ink-muted">Збери речення на своєму пристрої</p>
            {revealed && (
              <p lang="en" className="mt-1 font-display text-4xl font-bold text-ink">
                {question.target.term}
              </p>
            )}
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
        {(kind === "order" ? [] : question.options).map((option, optionIndex) => (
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
