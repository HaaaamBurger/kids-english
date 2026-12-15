"use client";

import { SkipGameButton } from "./live-quiz";
import { ArrowRight, Eye, EyeOff, Timer, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { GAME_BUTTON_LIME, GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "@/app/play/_ui";
import type { BoardPlayer } from "@/app/play/[groupId]/lesson/[lessonId]/board-game";
import { shuffle } from "@/app/play/[groupId]/lesson/[lessonId]/games";
import { WordPrompt } from "@/app/play/[groupId]/lesson/[lessonId]/movement-games";
import { GroupAvatar } from "@/components/group-avatar";
import { cn } from "@/lib/cn";
import type { LiveMessage } from "@/lib/live-room";
import { speakEnglish } from "@/lib/speak";
import type { GameResult, Lesson } from "@/lib/teacher-store";
import { lessonWordsFor } from "@/lib/word-groups";
import type { ClassRoom } from "./class-room";

const DEFAULT_ROUNDS = 8;
const ACTING_SECONDS = 60;

type LiveCrocodileProps = {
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
export const LiveCrocodile = ({ lesson, classPlayers, room, topicId, onFinish }: LiveCrocodileProps) => {
  const words = lessonWordsFor(lesson, topicId);
  const rounds = lesson.gameSettings?.crocodile?.rounds ?? DEFAULT_ROUNDS;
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
  // The word is for the child who shows it, on their own device: hidden on the class screen until revealed.
  const [wordHidden, setWordHidden] = useState(true);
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
          Для крокодила потрібні слова уроку 🙂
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
          <span aria-hidden="true">🐊 </span>Слово {index + 1} з {game.words.length}
        </span>
        <span className="rounded-[14px] border-[3px] border-b-[5px] border-lime-700/40 bg-lime-100 px-3 py-1 tabular-nums">
          Вгадали: {guessedCount}
        </span>
      </div>

      <fieldset className="flex w-full max-w-2xl flex-col gap-2">
        <legend className="mb-2 flex items-center gap-2 font-display text-xl font-bold text-ink">
          <UserRound aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Хто показує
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
              {actor ? `${actor.name} показує слово без слів 🤫` : "Оберіть, хто показує"}
            </p>
            <p className="text-lg font-bold text-ink-muted">
              Слово бачить лише {actor ? actor.name : "вибрана дитина"} на своєму пристрої. Решта
              вгадують англійською.
            </p>
            <p className="font-display text-3xl font-bold text-ink tabular-nums">
              <Timer aria-hidden="true" className="mr-1 inline size-7 align-[-4px]" strokeWidth={2.5} />
              <span className="sr-only">Залишилось секунд: </span>
              {secondsLeft > 0 ? `${secondsLeft} с` : "Час вийшов!"}
            </p>
          </div>
          {wordHidden ? (
            <div
              aria-hidden="true"
              className="flex h-40 w-full max-w-2xl items-center justify-center rounded-[28px] border-[3px] border-dashed border-mint-700/40 bg-surface-muted text-7xl"
            >
              🐊
            </div>
          ) : (
            <WordPrompt term={word.term} compact />
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              aria-pressed={wordHidden}
              onClick={() => setWordHidden(!wordHidden)}
              className={cn(GAME_BUTTON_WHITE, "px-5 py-3 text-lg")}
            >
              {wordHidden ? (
                <Eye aria-hidden="true" className="size-5" strokeWidth={2.5} />
              ) : (
                <EyeOff aria-hidden="true" className="size-5" strokeWidth={2.5} />
              )}
              {wordHidden ? "Показати слово на моєму екрані" : "Сховати слово (проєктор)"}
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
