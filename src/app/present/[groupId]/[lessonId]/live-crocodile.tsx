"use client";

import { SkipGameButton } from "./live-quiz";
import { AppWindow, ArrowRight, Eye, Timer, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { GAME_BUTTON_LIME, GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "@/app/play/_ui";
import type { BoardPlayer } from "@/app/play/[groupId]/lesson/[lessonId]/board-game";
import { shuffle } from "@/app/play/[groupId]/lesson/[lessonId]/games";
import { WordPrompt } from "@/app/play/[groupId]/lesson/[lessonId]/movement-games";
import { GroupAvatar } from "@/components/group-avatar";
import { cn } from "@/lib/cn";
import type { LiveActingMode, LiveMessage } from "@/lib/live-room";
import { openPrompterWindow, usePrompterCard } from "@/lib/teacher-prompter";
import { speakEnglish } from "@/lib/speak";
import type { GameResult, Lesson } from "@/lib/teacher-store";
import { lessonWordsFor } from "@/lib/word-groups";
import type { ClassRoom } from "./class-room";

const DEFAULT_ROUNDS = 8;
const ACTING_SECONDS = 60;

/** What changes between «Крокодил» (shown without words) and «Еліас» (explained in English). */
const MODE_TEXT: Record<LiveActingMode, { icon: string; title: string; who: string; acting: string; rule: string }> = {
  crocodile: {
    icon: "🐊",
    title: "Крокодил",
    who: "Хто показує",
    acting: "показує слово без слів 🤫",
    rule: "Решта вгадують англійською.",
  },
  alias: {
    icon: "💬",
    title: "Еліас",
    who: "Хто пояснює",
    acting: "пояснює слово англійською 🗣️",
    rule: "Саме слово називати не можна. Решта вгадують англійською.",
  },
};

type LiveCrocodileProps = {
  /** «Крокодил» or «Еліас»: the same round, only how the word is given away differs. */
  mode?: LiveActingMode;
  lesson: Lesson;
  classPlayers: BoardPlayer[];
  room: ClassRoom;
  /** The word topic the lesson's game plays (undefined: all words). */
  topicId?: string;
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

/** The next child after `currentId`, preferring those whose device is connected. */
const nextActor = (players: BoardPlayer[], online: string[], currentId: string | null) => {
  const start = players.findIndex((player) => player.id === currentId);
  const ordered = players.map((_, offset) => players[(start + 1 + offset) % players.length]);
  const candidates = ordered.filter((player): player is BoardPlayer => Boolean(player));
  return candidates.find((player) => online.includes(player.id)) ?? candidates[0] ?? null;
};

/**
 * «Крокодил» with the children's devices: the teacher picks who shows, only that child's device
 * (and the teacher's screen) gets the word, the other devices say «Вгадуйте!». After «Вгадали!»
 * or «Пропустити» every device sees the word, and the turn passes to the next child with a new word.
 */
export const LiveCrocodile = ({ mode = "crocodile", lesson, classPlayers, room, topicId, onFinish }: LiveCrocodileProps) => {
  const text = MODE_TEXT[mode];
  const words = lessonWordsFor(lesson, topicId);
  const rounds = lesson.gameSettings?.[mode]?.rounds ?? DEFAULT_ROUNDS;
  const [game] = useState(() => ({
    id: crypto.randomUUID().slice(0, 8),
    words: shuffle(words).slice(0, Math.min(rounds, words.length)),
  }));
  const [index, setIndex] = useState(0);
  const [actorId, setActorId] = useState<string | null>(
    () => nextActor(classPlayers, room.online, null)?.id ?? null,
  );
  const [revealed, setRevealed] = useState(false);
  const [guessed, setGuessed] = useState<boolean | null>(null);
  const [guessedCount, setGuessedCount] = useState(0);
  // The class screen is often shared: the word shows only while the teacher holds the button down.
  const [isPeeking, setIsPeeking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(ACTING_SECONDS);
  const { show } = room;

  const word = game.words[index];
  const actor = classPlayers.find((player) => player.id === actorId) ?? null;

  const message: LiveMessage =
    word && actorId
      ? {
          type: "crocodile",
          crocodile: {
            game: game.id,
            mode,
            round: index + 1,
            total: game.words.length,
            actorId,
            word: word.term,
            translation: word.translation,
            revealed,
          },
        }
      : { type: "waiting" };
  const messageKey = JSON.stringify(message);

  useEffect(() => {
    show(JSON.parse(messageKey) as LiveMessage);
  }, [show, messageKey]);

  useEffect(() => () => show({ type: "waiting" }), [show]);

  usePrompterCard(
    word && actor && !revealed
      ? {
          gameTitle: text.title,
          word: word.term,
          translation: word.translation,
          actorName: actor.name,
          round: index + 1,
          total: game.words.length,
        }
      : null,
  );

  // The timer starts again for every new word and every new child.
  useEffect(() => {
    if (revealed) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setSecondsLeft(Math.max(0, ACTING_SECONDS - Math.floor((Date.now() - startedAt) / 1000)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [revealed, index, actorId]);

  if (!word) {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-center font-display text-2xl font-bold text-ink">
          Для гри потрібні слова уроку 🙂
        </p>
        <SkipGameButton onClick={() => onFinish({ correct: 0, total: 0, mistakes: [] })} />
      </div>
    );
  }

  const pickActor = (id: string) => {
    setActorId(id);
    setSecondsLeft(ACTING_SECONDS);
  };

  const finishRound = (wasGuessed: boolean) => {
    setGuessed(wasGuessed);
    if (wasGuessed) setGuessedCount(guessedCount + 1);
    setRevealed(true);
    speakEnglish(word.term);
  };

  const last = index + 1 >= game.words.length;
  const upNext = nextActor(classPlayers, room.online, actorId);

  const next = () => {
    if (last) {
      show({ type: "waiting" });
      onFinish({ correct: guessedCount, total: index + 1, mistakes: [] });
      return;
    }
    setIndex(index + 1);
    setActorId(upNext?.id ?? actorId);
    setRevealed(false);
    setGuessed(null);
    setSecondsLeft(ACTING_SECONDS);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-full max-w-2xl items-center justify-between gap-3 font-display text-xl font-bold text-ink">
        <span>
          <span aria-hidden="true">{text.icon} </span>
          {text.title} · слово {index + 1} з {game.words.length}
        </span>
        <span className="rounded-[14px] border-[3px] border-b-[5px] border-lime-700/40 bg-lime-100 px-3 py-1 tabular-nums">
          Вгадали: {guessedCount}
        </span>
      </div>

      <fieldset className="flex w-full max-w-2xl flex-col gap-2">
        <legend className="mb-2 flex items-center gap-2 font-display text-xl font-bold text-ink">
          <UserRound aria-hidden="true" className="size-5" strokeWidth={2.5} />
          {text.who}
        </legend>
        <div className="flex flex-wrap gap-2">
          {classPlayers.map((player) => {
            const chosen = player.id === actorId;
            const here = room.online.includes(player.id);
            return (
              <button
                key={player.id}
                type="button"
                aria-pressed={chosen}
                onClick={() => pickActor(player.id)}
                className={cn(
                  "flex items-center gap-2 rounded-[18px] border-[3px] border-b-[6px] py-1.5 pr-4 pl-1.5 font-display text-lg font-bold text-ink transition-transform focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5",
                  chosen ? "border-brand-700 bg-brand-100" : "border-ink/15 bg-surface-card",
                  !here && !chosen && "opacity-60",
                )}
              >
                <GroupAvatar avatar={player.avatar} size="sm" />
                {player.name}
                <span className="sr-only">{here ? " (на зв’язку)" : " (не підключено)"}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {revealed ? (
        <>
          <p role="status" className="font-display text-3xl font-bold text-ink">
            {guessed ? "Так! Молодці! 🎉" : "Це було слово:"}
          </p>
          <WordPrompt term={word.term} />
          {word.translation && (
            <p className="font-display text-3xl font-bold text-ink-muted">{word.translation}</p>
          )}
          <button type="button" onClick={next} className={cn(GAME_BUTTON_PRIMARY, "px-8 py-4 text-2xl")}>
            {last ? "Готово" : `Далі: ${upNext?.name ?? "наступна дитина"}, нове слово`}
            <ArrowRight aria-hidden="true" className="size-6" strokeWidth={2.5} />
          </button>
        </>
      ) : (
        <>
          <div className="flex w-full max-w-2xl flex-col items-center gap-2 rounded-[28px] border-[3px] border-b-[8px] border-mint-700/40 bg-mint-100 px-6 py-5 text-center">
            <p role="status" className="font-display text-3xl font-bold text-ink">
              {actor ? `${actor.name} ${text.acting}` : `${text.who}? Оберіть дитину`}
            </p>
            <p className="text-lg font-bold text-ink-muted">
              Слово бачить лише {actor ? actor.name : "вибрана дитина"} на своєму пристрої. {text.rule}
            </p>
            <p className="font-display text-3xl font-bold text-ink tabular-nums">
              <Timer aria-hidden="true" className="mr-1 inline size-7 align-[-4px]" strokeWidth={2.5} />
              <span className="sr-only">Залишилось секунд: </span>
              {secondsLeft > 0 ? `${secondsLeft} с` : "Час вийшов!"}
            </p>
          </div>
          {isPeeking ? (
            <WordPrompt term={word.term} compact />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-40 w-full max-w-2xl items-center justify-center rounded-[28px] border-[3px] border-dashed border-mint-700/40 bg-surface-muted text-7xl"
            >
              {text.icon}
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <PeekButton onPeek={setIsPeeking} />
            <button type="button" onClick={openPrompterWindow} className={cn(GAME_BUTTON_WHITE, "px-5 py-3 text-lg")}>
              <AppWindow aria-hidden="true" className="size-5" strokeWidth={2.5} />
              Слово для мене в окремому вікні
            </button>
            <button
              type="button"
              onClick={() => finishRound(true)}
              className={cn(GAME_BUTTON_LIME, "px-8 py-3 text-2xl")}
            >
              🎉 Вгадали!
            </button>
            <button
              type="button"
              onClick={() => finishRound(false)}
              className={cn(GAME_BUTTON_WHITE, "px-6 py-3 text-2xl")}
            >
              Пропустити
            </button>
          </div>
        </>
      )}
    </div>
  );
};

/**
 * The word on the class screen only while the button is held (mouse, touch, or Space / Enter held down): a quick
 * look for the teacher that doesn't stay up on a shared screen.
 */
const PeekButton = ({ onPeek }: { onPeek: (isPeeking: boolean) => void }) => (
  <button
    type="button"
    onPointerDown={() => onPeek(true)}
    onPointerUp={() => onPeek(false)}
    onPointerLeave={() => onPeek(false)}
    onPointerCancel={() => onPeek(false)}
    onKeyDown={(event) => {
      if (event.key === " " || event.key === "Enter") onPeek(true);
    }}
    onKeyUp={() => onPeek(false)}
    onBlur={() => onPeek(false)}
    className={cn(GAME_BUTTON_WHITE, "touch-none px-5 py-3 text-lg select-none")}
  >
    <Eye aria-hidden="true" className="size-5" strokeWidth={2.5} />
    Тримайте, щоб підглянути слово
  </button>
);
