"use client";

import { ArrowLeft, RotateCcw, SendHorizontal, Volume2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnswerTile, type TileState } from "@/app/play/[groupId]/lesson/[lessonId]/games";
import { WordPrompt } from "@/app/play/[groupId]/lesson/[lessonId]/movement-games";
import { GroupAvatar } from "@/components/group-avatar";
import { WorldBackdrop } from "@/components/world-backdrop";
import { cn } from "@/lib/cn";
import {
  isKnownKind,
  joinLiveRoom,
  type LiveCrocodile,
  type LiveMessage,
  type LiveRoom,
  type LiveStatus,
} from "@/lib/live-room";
import { speakEnglish } from "@/lib/speak";
import { readStudentSession } from "@/lib/student-session";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";
import { matchesAnswer } from "@/lib/video-quiz";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE, GAME_PANEL } from "../../_ui";

/** Hears the teacher's room: the latest thing her screen shows, or null before she answers. */
export const useLiveRoom = (groupId: string, studentId: string | null) => {
  const [screen, setScreen] = useState<LiveMessage | null>(null);
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const room = useRef<LiveRoom | null>(null);

  useEffect(() => {
    if (!studentId) return;
    // Say hello on the first message from the teacher's screen, and again after it closed or reloaded:
    // a hello sent before her room was open is lost.
    let greeted = false;
    const joined = joinLiveRoom(
      groupId,
      (message) => {
        if (message.type === "hello" || message.type === "answer") return;
        if (message.type === "closed") greeted = false;
        else if (!greeted) {
          greeted = true;
          joined.send({ type: "hello", studentId });
        }
        setScreen(message);
      },
      setStatus,
    );
    room.current = joined;
    joined.send({ type: "hello", studentId });
    return () => {
      joined.leave();
      room.current = null;
    };
  }, [groupId, studentId]);

  const answer = (game: string, round: number, choice: string) => {
    if (studentId) room.current?.send({ type: "answer", game, round, studentId, choice });
  };
  return { screen, status, answer };
};

/** The child's device during the lesson: the four answers as big buttons, the result after the teacher shows it. */
export const LiveAnswer = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { students } = useTeacherState();
  const isClient = useIsClient();
  const studentId = isClient ? readStudentSession(groupId) : null;
  const student = students.find((item) => item.id === studentId && item.groupId === groupId);
  const { screen, status, answer } = useLiveRoom(groupId, student ? student.id : null);
  const [picked, setPicked] = useState<Record<string, string>>({});
  // A typed video question: what the child is writing before sending it.
  const [draft, setDraft] = useState({ key: "", text: "" });
  // «Збери речення»: the positions of the words tapped into the line, per question.
  const [built, setBuilt] = useState({ key: "", order: [] as number[] });

  if (!isClient) return null;

  const back = (
    <Link href={`/play/${groupId}`} className={cn(GAME_BUTTON_WHITE, "w-max px-5 py-2.5 text-lg")}>
      <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
      До мого світу
    </Link>
  );

  if (!student) {
    return (
      <Frame back={back}>
        <h1 className="font-display text-3xl font-bold text-ink">Спершу обери себе 👋</h1>
      </Frame>
    );
  }

  const question = screen?.type === "question" || screen?.type === "reveal" ? screen.question : null;
  const correct = screen?.type === "reveal" ? screen.correct : null;
  const accepted = screen?.type === "reveal" ? screen.accepted : undefined;
  const pickKey = question ? `${question.game}:${question.round}` : "";
  const mine = question ? picked[pickKey] : undefined;

  if (screen?.type === "crocodile") {
    const { crocodile } = screen;
    const actor = students.find((item) => item.id === crocodile.actorId);
    return (
      <Frame back={back} wide>
        <CrocodileScreen
          crocodile={crocodile}
          isActor={crocodile.actorId === student.id}
          actorName={actor?.name}
        />
      </Frame>
    );
  }

  if (!question) {
    const text =
      status === "error"
        ? "Немає з’єднання. Перевір інтернет і відкрий сторінку ще раз."
        : screen?.type === "closed"
          ? "Гру завершено. Дякую! 🙌"
          : screen?.type === "waiting"
            ? "Чекаємо на питання від вчительки…"
            : "Чекаємо, поки вчителька відкриє гру…";
    return (
      <Frame back={back}>
        <GroupAvatar avatar={student.avatar} size="xl" />
        <h1 className="font-display text-3xl font-bold text-ink">{student.name}</h1>
        <p role="status" className="text-2xl font-bold text-ink-muted">
          {text}
        </p>
      </Frame>
    );
  }

  if (!isKnownKind(question.kind)) {
    return (
      <Frame back={back}>
        <span aria-hidden="true" className="text-7xl">🔄</span>
        <h1 role="status" className="font-display text-3xl font-bold text-ink">
          Онови сторінку, щоб грати далі
        </h1>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-xl")}
        >
          Оновити
        </button>
      </Frame>
    );
  }

  const choose = (choice: string) => {
    if (mine || correct) return;
    setPicked({ ...picked, [pickKey]: choice });
    answer(question.game, question.round, choice);
  };
  /** Picked by mistake: until the teacher shows the answer, the child can take it back and answer again. */
  const changeAnswer = () => {
    if (!mine || correct) return;
    setPicked(Object.fromEntries(Object.entries(picked).filter(([key]) => key !== pickKey)));
    if (question.typed) setDraft({ key: pickKey, text: mine });
  };
  // Unsent text belongs to its question: a new question starts empty.
  const draftText = draft.key === pickKey ? draft.text : "";
  const builtOrder = built.key === pickKey ? built.order : [];
  const builtSentence = builtOrder.map((position) => question.options[position]).join(" ");
  const mineIsRight = Boolean(mine) && (accepted ? matchesAnswer(mine ?? "", accepted) : mine === correct);
  const tileState = (term: string): TileState => {
    if (correct) {
      if (term === correct) return mine === correct ? "right" : "reveal";
      return term === mine ? "wrong" : "faded";
    }
    if (!mine) return "idle";
    return term === mine ? "idle" : "faded";
  };

  return (
    <Frame back={back} wide>
      <p className="font-bold text-ink-muted tabular-nums">
        Питання {question.round} з {question.total}
      </p>
      {question.kind === "video" ? (
        <h1 lang="en" className="font-display text-4xl font-bold text-ink">
          <span lang="uk" className="block text-lg text-ink-muted">Питання з відео 🎬</span>
          {question.prompt}
        </h1>
      ) : question.kind === "write" ? (
        <h1 className="font-display text-4xl font-bold text-ink">
          <span className="block text-lg text-ink-muted">Напиши англійською</span>
          {question.prompt}
        </h1>
      ) : question.kind === "order" ? (
        <h1 className="font-display text-3xl font-bold text-ink">Збери речення 🧱</h1>
      ) : question.kind === "sentence" ? (
        <h1 className="font-display text-3xl font-bold text-ink">
          <span className="block text-lg text-ink-muted">Напиши речення 📝</span>
          <span lang="en">{question.prompt}</span>
        </h1>
      ) : question.kind === "form" ? (
        <h1 lang="en" className="font-display text-4xl leading-snug font-bold text-ink">
          <span lang="uk" className="block text-lg text-ink-muted">Обери правильне слово</span>
          {question.prompt.replace("___", correct ? `[${correct}]` : "_____")}
        </h1>
      ) : question.kind === "lava" ? (
        <h1 className="font-display text-4xl font-bold text-ink">
          <span className="block text-lg text-ink-muted">Підлога — лава 🌋 Обери переклад</span>
          <span lang="en">{question.prompt}</span>
        </h1>
      ) : question.kind === "match" ? (
        <h1 className="font-display text-4xl font-bold text-ink">
          <span className="block text-lg text-ink-muted">Знайди переклад 🧲</span>
          <span lang="en">{question.prompt}</span>
        </h1>
      ) : question.kind === "quiz" ? (
        <h1 className="font-display text-4xl font-bold text-ink">
          <span className="block text-lg text-ink-muted">Як це англійською?</span>
          {question.prompt}
        </h1>
      ) : (
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => question.say && speakEnglish(question.say)}
            aria-label="Послухати слово"
            className="flex size-20 shrink-0 items-center justify-center rounded-full border-[3px] border-b-8 border-sky-700/40 bg-sky-100 text-sky-700 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus active:scale-95"
          >
            <Volume2 aria-hidden="true" className="size-10" strokeWidth={2.25} />
          </button>
          <h1 className="font-display text-3xl font-bold text-ink">Послухай і обери!</h1>
        </div>
      )}
      {question.kind === "order" ? (
        <SentenceBuilder
          words={question.options}
          order={mine || correct ? [] : builtOrder}
          sent={mine}
          locked={Boolean(mine || correct)}
          right={correct ? mineIsRight : undefined}
          onChange={(order) => setBuilt({ key: pickKey, order })}
          onSend={() => {
            if (builtOrder.length === question.options.length) choose(builtSentence);
          }}
        />
      ) : question.typed ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (draftText.trim()) choose(draftText.trim());
          }}
          className="flex w-full items-center gap-3"
        >
          <input
            value={mine ?? draftText}
            onChange={(event) => setDraft({ key: pickKey, text: event.target.value })}
            readOnly={Boolean(mine || correct)}
            aria-label="Твоя відповідь"
            lang="en"
            maxLength={120}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Type…"
            className={cn(
              "min-w-0 flex-1 rounded-[20px] border-[3px] border-b-8 px-4 py-3 font-display text-2xl font-bold text-ink placeholder:text-ink-muted focus:shadow-focus focus:outline-none",
              !correct || !mine
                ? "border-ink/15 bg-surface-card"
                : mineIsRight
                  ? "border-lime-700/60 bg-lime-100"
                  : "border-ink-danger/60 bg-surface-muted",
            )}
          />
          {!mine && !correct && (
            <button
              type="submit"
              disabled={!draftText.trim()}
              aria-label="Надіслати"
              className={cn(GAME_BUTTON_PRIMARY, "size-16 shrink-0 rounded-full disabled:opacity-60")}
            >
              <SendHorizontal aria-hidden="true" className="size-7" strokeWidth={2.75} />
            </button>
          )}
        </form>
      ) : (
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          {question.options.map((option, optionIndex) => (
            <AnswerTile
              key={option}
              index={optionIndex}
              label={option}
              disabled={Boolean(mine || correct)}
              onClick={() => choose(option)}
              state={tileState(option)}
            />
          ))}
        </div>
      )}
      <p role="status" className="min-h-9 font-display text-2xl font-bold text-ink">
        {correct
          ? mineIsRight
            ? "Так! ⭐"
            : `Правильно: ${correct}`
          : mine
            ? "Відповідь прийнято ✓ Чекаємо на інших…"
            : ""}
      </p>
      {mine && !correct && (
        <button
          type="button"
          onClick={changeAnswer}
          className="inline-flex items-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-5 py-2.5 text-lg font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
        >
          <RotateCcw aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Змінити відповідь
        </button>
      )}
    </Frame>
  );
};

/** «Збери речення» on the device: tap the words into the line (tap again to take one back), then send. */
const SentenceBuilder = ({
  words,
  order,
  sent,
  locked,
  right,
  onChange,
  onSend,
}: {
  words: string[];
  order: number[];
  sent?: string;
  locked: boolean;
  right?: boolean;
  onChange: (order: number[]) => void;
  onSend: () => void;
}) => {
  const complete = order.length === words.length;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p
        lang="en"
        aria-label="Твоє речення"
        className={cn(
          "flex min-h-20 w-full flex-wrap items-center justify-center gap-2 rounded-[20px] border-[3px] border-b-8 p-3 font-display text-2xl font-bold text-ink",
          right === undefined
            ? "border-ink/15 bg-surface-card"
            : right
              ? "border-lime-700/60 bg-lime-100"
              : "border-ink-danger/60 bg-surface-muted",
        )}
      >
        {sent ??
          order.map((position) => (
            <button
              key={position}
              type="button"
              disabled={locked}
              onClick={() => onChange(order.filter((item) => item !== position))}
              className="rounded-[14px] border-[3px] border-b-[6px] border-brand-600/40 bg-brand-100 px-3 py-1 active:translate-y-0.5"
            >
              {words[position]}
            </button>
          ))}
      </p>
      {!locked && (
        <>
          <div lang="en" className="flex flex-wrap justify-center gap-2">
            {words.map((word, position) =>
              order.includes(position) ? null : (
                <button
                  key={position}
                  type="button"
                  onClick={() => onChange([...order, position])}
                  className="rounded-[14px] border-[3px] border-b-[6px] border-ink/15 bg-surface-card px-4 py-2 font-display text-2xl font-bold text-ink active:translate-y-0.5"
                >
                  {word}
                </button>
              ),
            )}
          </div>
          <button
            type="button"
            disabled={!complete}
            onClick={onSend}
            className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-xl disabled:opacity-60")}
          >
            <SendHorizontal aria-hidden="true" className="size-6" strokeWidth={2.75} />
            Надіслати
          </button>
        </>
      )}
    </div>
  );
};

const isAlias = (crocodile: LiveCrocodile) => crocodile.mode === "alias";

/** «Крокодил» / «Еліас»: the chosen child sees the word, the others guess; after the round everyone sees it. */
const CrocodileScreen = ({
  crocodile,
  isActor,
  actorName,
}: {
  crocodile: LiveCrocodile;
  isActor: boolean;
  actorName?: string;
}) => (
  <>
    <p className="font-bold text-ink-muted tabular-nums">
      <span aria-hidden="true">{isAlias(crocodile) ? "💬" : "🐊"} </span>
      {isAlias(crocodile) ? "Еліас" : "Крокодил"} · слово {crocodile.round} з {crocodile.total}
    </p>
    {crocodile.revealed ? (
      <>
        <h1 role="status" className="font-display text-3xl font-bold text-ink">
          Це було слово:
        </h1>
        <WordPrompt term={crocodile.word} compact />
        {crocodile.translation && (
          <p className="font-display text-2xl font-bold text-ink-muted">{crocodile.translation}</p>
        )}
      </>
    ) : isActor ? (
      <>
        <h1 role="status" className="font-display text-4xl font-bold text-ink">
          {isAlias(crocodile) ? "Твоя черга пояснювати! 🗣️" : "Твоя черга показувати! 🤫"}
        </h1>
        <WordPrompt term={crocodile.word} compact />
        {crocodile.translation && (
          <p className="font-display text-2xl font-bold text-ink-muted">{crocodile.translation}</p>
        )}
        <p className="text-xl font-bold text-ink-muted">
          {isAlias(crocodile)
            ? "Поясни це слово англійською, але саме слово не називай. Не показуй екран!"
            : "Покажи це слово без слів. Нікому не кажи і не показуй екран!"}
        </p>
      </>
    ) : (
      <>
        <span aria-hidden="true" className="text-8xl">
          🤔
        </span>
        <h1 role="status" className="font-display text-5xl font-bold text-ink">
          Вгадуйте!
        </h1>
        <p className="text-2xl font-bold text-ink-muted">
          {actorName ?? "Хтось"} {isAlias(crocodile) ? "пояснює" : "показує"} слово. Кажи відповідь
          англійською!
        </p>
      </>
    )}
  </>
);

const Frame = ({
  back,
  wide = false,
  children,
}: {
  back: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) => (
  <main className="flex min-h-screen flex-col gap-6 p-5">
    <WorldBackdrop />
    {back}
    <div
      className={cn(
        GAME_PANEL,
        "mx-auto my-auto flex w-full flex-col items-center gap-6 p-8 text-center",
        wide ? "max-w-3xl" : "max-w-lg",
      )}
    >
      {children}
    </div>
  </main>
);

/** On the child's world: a big button that appears while the teacher's screen has the game open. */
export const LiveLessonButton = ({ groupId, studentId }: { groupId: string; studentId: string }) => {
  const { screen } = useLiveRoom(groupId, studentId);
  if (!screen || screen.type === "closed") return null;
  return (
    <Link
      href={`/play/${groupId}/live`}
      className={cn(GAME_BUTTON_PRIMARY, "mt-2 animate-[bounce_1s_ease-in-out_2] px-5 py-2.5 text-lg")}
    >
      <span aria-hidden="true">🙋</span>
      Відповідати на уроці
    </Link>
  );
};
