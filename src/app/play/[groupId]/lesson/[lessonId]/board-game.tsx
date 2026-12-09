"use client";

import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import {
  KubikPixel,
  PAWN_COLORS,
  type PawnColor,
} from "@/components/kubik-pixel";
import { Dice3D } from "@/components/dice-3d";
import { cn } from "@/lib/cn";
import type { GameResult, GroupAvatarChoice } from "@/lib/teacher-store";
import { SkipButton, type WordItem } from "./games";

/*
  "Ladders and slides": a board game for the topic's words. On your turn you answer a word question;
  a right answer lets you roll the die and walk your Kubik forward. Ladders lift you up, slides take you back.
  The first pawn to reach the castle wins. Solo it's the child against Kubik; in class every child has a pawn.
*/

export type BoardPlayer = {
  id: string;
  name: string;
  avatar?: GroupAvatarChoice;
  bot?: boolean;
};

const COLUMNS = 6;
const ROWS = 5;
const FINISH = COLUMNS * ROWS;
const LADDERS: Record<number, number> = { 3: 12, 8: 17, 15: 26 };
const SLIDES: Record<number, number> = { 14: 4, 22: 13, 28: 19 };
const STEP_MS = 260;
const AFTER_ANSWER_MS = 1300;
const BOT_THINK_MS = 1100;
const BOT_RIGHT_CHANCE = 0.65;
const MAX_TURNS = 80;
const ROLL_MS = 1100;

/** Squares snake across the rows: left to right on the bottom row, then back, like a real board. */
const squareCenter = (square: number) => {
  const index = square - 1;
  const row = Math.floor(index / COLUMNS);
  const column =
    row % 2 === 0 ? index % COLUMNS : COLUMNS - 1 - (index % COLUMNS);
  return {
    x: ((column + 0.5) / COLUMNS) * 100,
    y: ((ROWS - 1 - row + 0.5) / ROWS) * 100,
  };
};

const shuffle = <T,>(items: T[]) =>
  items
    .map((item) => ({ item, key: Math.random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);

type Question = { target: WordItem; options: string[] };

const makeQuestion = (items: WordItem[]): Question | null => {
  const [target] = shuffle(items);
  if (!target) return null;
  const others = shuffle(
    items.filter((item) => item.term !== target.term),
  ).slice(0, 2);
  return {
    target,
    options: shuffle([target.term, ...others.map((item) => item.term)]),
  };
};

type Phase =
  | { kind: "ask"; question: Question; picked?: string }
  | { kind: "roll" }
  | { kind: "rolling"; face: number }
  | { kind: "moving"; note?: string }
  | { kind: "won"; playerIndex: number };

type BoardGameProps = {
  items: WordItem[];
  players: BoardPlayer[];
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

export const BoardGame = ({ items, players, onFinish }: BoardGameProps) => {
  const words = items.filter((item) => item.translation);
  const [positions, setPositions] = useState<number[]>(() =>
    players.map(() => 1),
  );
  const [turn, setTurn] = useState(0);
  const [turnsPlayed, setTurnsPlayed] = useState(0);
  const [phase, setPhase] = useState<Phase>(() => {
    const question = makeQuestion(words);
    return question ? { kind: "ask", question } : { kind: "roll" };
  });
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [rolls, setRolls] = useState(0);
  const score = useRef({ correct: 0, total: 0, mistakes: [] as string[] });
  const timers = useRef<number[]>([]);
  const player = players[turn];

  useEffect(
    () => () => timers.current.forEach((timer) => window.clearTimeout(timer)),
    [],
  );
  const later = (callback: () => void, ms: number) => {
    timers.current.push(window.setTimeout(callback, ms));
  };

  const nextTurn = (positionsNow: number[]) => {
    const next = (turn + 1) % players.length;
    const played = turnsPlayed + 1;
    setTurnsPlayed(played);
    if (played >= MAX_TURNS) {
      const leader = positionsNow.indexOf(Math.max(...positionsNow));
      setPhase({ kind: "won", playerIndex: leader });
      return;
    }
    setTurn(next);
    const question = makeQuestion(words);
    setPhase(question ? { kind: "ask", question } : { kind: "roll" });
  };

  /** Walks the pawn one square at a time, then follows a ladder or slide if it stops on one. */
  const walk = (from: number, steps: number, positionsNow: number[]) => {
    const target = Math.min(from + steps, FINISH);
    const path = Array.from(
      { length: target - from },
      (_, index) => from + index + 1,
    );
    setPhase({ kind: "moving" });
    path.forEach((square, index) => {
      later(
        () =>
          setPositions((current) =>
            current.map((value, playerIndex) =>
              playerIndex === turn ? square : value,
            ),
          ),
        STEP_MS * (index + 1),
      );
    });
    const arrive = STEP_MS * (path.length + 1);
    later(() => {
      const jumpTo = LADDERS[target] ?? SLIDES[target];
      const finalSquare = jumpTo ?? target;
      const finalPositions = positionsNow.map((value, playerIndex) =>
        playerIndex === turn ? finalSquare : value,
      );
      if (jumpTo) {
        setPhase({
          kind: "moving",
          note: LADDERS[target]
            ? `🪜 Драбинка! Вгору на ${jumpTo}!`
            : `🛝 Гірка! Вниз на ${jumpTo}…`,
        });
        setPositions(finalPositions);
      }
      later(
        () => {
          if (finalSquare >= FINISH) {
            setPhase({ kind: "won", playerIndex: turn });
            return;
          }
          nextTurn(finalPositions);
        },
        jumpTo ? 1400 : 500,
      );
    }, arrive);
  };

  const roll = () => {
    const result = 1 + Math.floor(Math.random() * 6);
    setPhase({ kind: "rolling", face: result });
    setRolls(rolls + 1);
    later(() => {
      setLastRoll(result);
      walk(positions[turn] ?? 1, result, positions);
    }, ROLL_MS);
  };

  const answer = (term: string) => {
    if (phase.kind !== "ask" || phase.picked) return;
    const right = term === phase.question.target.term;
    setPhase({ ...phase, picked: term });
    if (!player?.bot) {
      score.current.total += 1;
      if (right) score.current.correct += 1;
      else if (!score.current.mistakes.includes(phase.question.target.term))
        score.current.mistakes.push(phase.question.target.term);
    }
    later(
      () =>
        right
          ? player?.bot
            ? roll()
            : setPhase({ kind: "roll" })
          : nextTurn(positions),
      AFTER_ANSWER_MS,
    );
  };

  // Kubik takes his turn by himself.
  useEffect(() => {
    if (!player?.bot || phase.kind !== "ask" || phase.picked) return;
    const { question } = phase;
    const timer = window.setTimeout(() => {
      const right = Math.random() < BOT_RIGHT_CHANCE;
      const wrong = question.options.find(
        (option) => option !== question.target.term,
      );
      answer(right || !wrong ? question.target.term : wrong);
    }, BOT_THINK_MS);
    return () => window.clearTimeout(timer);
  });

  const shirt = (index: number): PawnColor =>
    PAWN_COLORS[index % PAWN_COLORS.length] ?? "V";
  const winner = phase.kind === "won" ? players[phase.playerIndex] : undefined;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_280px] items-start gap-5">
      <Board
        positions={positions}
        shirts={players.map((_, index) => shirt(index))}
        active={turn}
      />

      <div className="flex flex-col gap-4">
        {winner ? (
          <div className="flex flex-col items-center gap-3 rounded-[24px] border-[3px] border-b-8 border-gold-700/40 bg-gold-100 p-5 text-center">
            <KubikPixel
              mood="happy"
              shirt={shirt(phase.kind === "won" ? phase.playerIndex : 0)}
              className="size-20 animate-[bounce_1s_ease-in-out_2]"
            />
            <p
              role="status"
              className="font-display text-2xl font-bold text-ink"
            >
              🏆 Перемога: {winner.name}!
            </p>
            <button
              type="button"
              autoFocus
              onClick={() =>
                onFinish({
                  ...score.current,
                  total: Math.max(score.current.total, 1),
                })
              }
              className="rounded-[18px] border-[3px] border-b-8 border-brand-900 bg-brand-600 px-6 py-3 font-display text-xl font-bold text-white focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1 active:border-b-4"
            >
              Далі
            </button>
          </div>
        ) : (
          <TurnCard
            player={player}
            shirt={shirt(turn)}
            phase={phase}
            lastRoll={lastRoll}
            rolls={rolls}
            onAnswer={answer}
            onRoll={roll}
          />
        )}

        <ol aria-label="Гравці" className="flex flex-col gap-2">
          {players.map((item, index) => (
            <li
              key={item.id}
              className={cn(
                "flex items-center gap-3 rounded-[16px] border-[3px] px-3 py-2",
                index === turn && !winner
                  ? "border-brand-600 bg-brand-50"
                  : "border-ink/10 bg-surface-card",
              )}
            >
              <KubikPixel shirt={shirt(index)} className="size-9 shrink-0" />
              <span className="min-w-0 flex-1 truncate font-display text-lg font-bold text-ink">
                {item.name}
              </span>
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-sm font-bold text-ink tabular-nums">
                <span className="sr-only">клітинка </span>
                {positions[index]}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};

type TurnCardProps = {
  player?: BoardPlayer;
  shirt: PawnColor;
  phase: Phase;
  lastRoll: number | null;
  rolls: number;
  onAnswer: (term: string) => void;
  onRoll: () => void;
};

const TurnCard = ({
  player,
  shirt,
  phase,
  lastRoll,
  rolls,
  onAnswer,
  onRoll,
}: TurnCardProps) => (
  <section
    aria-label="Хід"
    className="flex flex-col gap-3 rounded-[24px] border-[3px] border-b-8 border-brand-200 bg-surface-card p-4"
  >
    <div className="flex items-center gap-3">
      {player?.avatar ? (
        <GroupAvatar avatar={player.avatar} size="sm" />
      ) : (
        <KubikPixel shirt={shirt} className="size-10" />
      )}
      <p className="font-display text-xl font-bold text-ink">
        Хід: {player?.name}
      </p>
    </div>

    {phase.kind === "ask" && (
      <>
        <p className="text-center">
          <span className="block text-sm font-bold text-ink-muted">
            Як це англійською?
          </span>
          <span className="block font-display text-3xl font-bold text-ink">
            {phase.question.target.translation}
          </span>
        </p>
        <div className="flex flex-col gap-2">
          {phase.question.options.map((option) => {
            const isTarget = option === phase.question.target.term;
            const state = !phase.picked
              ? "idle"
              : isTarget
                ? "right"
                : option === phase.picked
                  ? "wrong"
                  : "faded";
            return (
              <button
                key={option}
                type="button"
                lang="en"
                disabled={Boolean(phase.picked) || player?.bot}
                onClick={() => onAnswer(option)}
                className={cn(
                  "flex items-center justify-between rounded-[16px] border-[3px] border-b-[6px] px-4 py-2.5 text-left font-display text-xl font-bold text-ink focus-visible:outline-none focus-visible:shadow-focus",
                  state === "idle" &&
                    "border-sky-700/30 bg-sky-100 hover:-translate-y-0.5 active:translate-y-0.5",
                  state === "right" && "border-lime-700/50 bg-lime-300",
                  state === "wrong" &&
                    "animate-[answer-shake_0.45s_ease-in-out_1] border-ink/20 bg-surface-muted text-ink-muted",
                  state === "faded" &&
                    "border-ink/10 bg-surface-muted opacity-50",
                )}
              >
                {option}
                {state === "right" && (
                  <Check
                    aria-hidden="true"
                    className="size-6 text-lime-700"
                    strokeWidth={3}
                  />
                )}
                {state === "wrong" && (
                  <X aria-hidden="true" className="size-6" strokeWidth={3} />
                )}
              </button>
            );
          })}
        </div>
        <p
          role="status"
          className="min-h-7 text-center font-display text-lg font-bold text-ink"
        >
          {player?.bot && !phase.picked
            ? "Кубик думає… 🤔"
            : !phase.picked
              ? ""
              : phase.picked === phase.question.target.term
                ? "Так! Кидай кубик 🎲"
                : `Правильно: ${phase.question.target.term}. Хід переходить далі`}
        </p>
        {!player?.bot && (
          <div className="flex justify-center">
            <SkipButton
              onClick={() => onAnswer("")}
              disabled={Boolean(phase.picked)}
            />
          </div>
        )}
      </>
    )}

    {(phase.kind === "roll" ||
      phase.kind === "rolling" ||
      phase.kind === "moving") && (
      <div className="flex flex-col items-center gap-3 pt-6">
        <Dice3D
          value={phase.kind === "rolling" ? phase.face : (lastRoll ?? 6)}
          spins={rolls}
        />
        {phase.kind === "roll" ? (
          <button
            type="button"
            autoFocus
            onClick={onRoll}
            className="w-full rounded-[20px] border-[3px] border-b-8 border-brand-900 bg-brand-600 px-6 py-3 font-display text-2xl font-bold text-white focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1 active:border-b-4"
          >
            Кинути кубик!
          </button>
        ) : (
          <p
            role="status"
            className="min-h-14 text-center font-display text-xl font-bold text-ink"
          >
            {phase.kind === "rolling"
              ? "Кидаємо…"
              : (phase.note ?? `Випало ${lastRoll}! Ідемо…`)}
          </p>
        )}
      </div>
    )}
  </section>
);

type BoardProps = { positions: number[]; shirts: PawnColor[]; active: number };

/** The board: grass and sky squares, ladders and slides drawn on top, pawns hopping between squares. Visual only; positions are in the player list. */
const Board = ({ positions, shirts, active }: BoardProps) => (
  <div
    aria-hidden="true"
    className="relative aspect-[6/5] w-full overflow-hidden rounded-[24px] border-[3px] border-b-8 border-lime-700/40 bg-lime-700/20"
  >
    <div className="grid size-full grid-cols-6 grid-rows-5 gap-1 p-1">
      {Array.from({ length: FINISH }, (_, visualIndex) => {
        // Grid cells run top-left to bottom-right; the squares snake upwards from the bottom-left.
        const visualRow = Math.floor(visualIndex / COLUMNS);
        const visualColumn = visualIndex % COLUMNS;
        const actualRow = ROWS - 1 - visualRow;
        const actualSquare =
          actualRow * COLUMNS +
          (actualRow % 2 === 0 ? visualColumn : COLUMNS - 1 - visualColumn) +
          1;
        const tone =
          (actualSquare + actualRow) % 2 === 0 ? "bg-lime-200" : "bg-lime-100";
        const ladder = LADDERS[actualSquare];
        const slide = SLIDES[actualSquare];
        return (
          <div
            key={actualSquare}
            className={cn(
              "relative flex flex-col items-start justify-between rounded-[10px] border-b-4 border-lime-700/20 p-1",
              actualSquare === FINISH
                ? "bg-gold-100"
                : actualSquare === 1
                  ? "bg-sky-100"
                  : tone,
            )}
          >
            <span className="font-display text-sm font-bold text-ink/70">
              {actualSquare}
            </span>
            {actualSquare === 1 && (
              <span className="self-center text-2xl">🏠</span>
            )}
            {actualSquare === FINISH && (
              <span className="self-center text-3xl">🏰</span>
            )}
            {ladder && (
              <span className="self-end rounded-full bg-white/80 px-1.5 text-xs font-bold text-lime-700">
                ↑{ladder}
              </span>
            )}
            {slide && (
              <span className="self-end rounded-full bg-white/80 px-1.5 text-xs font-bold text-pink-700">
                ↓{slide}
              </span>
            )}
          </div>
        );
      })}
    </div>

    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full"
    >
      {Object.entries(LADDERS).map(([from, to]) => {
        const a = squareCenter(Number(from));
        const b = squareCenter(Number(to));
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        const nx = (-dy / length) * 2.2;
        const ny = (dx / length) * 2.2;
        const rungs = 6;
        return (
          <g
            key={`ladder-${from}`}
            stroke="#8a5a3b"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          >
            <line
              x1={a.x + nx}
              y1={a.y + ny}
              x2={b.x + nx}
              y2={b.y + ny}
              strokeWidth={5}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={a.x - nx}
              y1={a.y - ny}
              x2={b.x - nx}
              y2={b.y - ny}
              strokeWidth={5}
              vectorEffect="non-scaling-stroke"
            />
            {Array.from({ length: rungs }, (_, index) => {
              const t = (index + 0.5) / rungs;
              const x = a.x + dx * t;
              const y = a.y + dy * t;
              return (
                <line
                  key={index}
                  x1={x + nx}
                  y1={y + ny}
                  x2={x - nx}
                  y2={y - ny}
                  strokeWidth={3}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </g>
        );
      })}
      {Object.entries(SLIDES).map(([from, to]) => {
        const a = squareCenter(Number(from));
        const b = squareCenter(Number(to));
        const bend = (a.x - b.x) * 0.3 + 10;
        const path = `M ${a.x} ${a.y} C ${a.x + bend} ${(a.y * 2 + b.y) / 3}, ${b.x - bend} ${(a.y + b.y * 2) / 3}, ${b.x} ${b.y}`;
        return (
          <g key={`slide-${from}`} fill="none" strokeLinecap="round">
            <path
              d={path}
              stroke="#db2777"
              strokeWidth={14}
              strokeOpacity={0.55}
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={path}
              stroke="#f9a8d4"
              strokeWidth={6}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
    </svg>

    {positions.map((square, index) => {
      const { x, y } = squareCenter(square);
      // Pawns sharing a square stand side by side.
      const sharing = positions
        .map((value, other) => (value === square ? other : -1))
        .filter((other) => other >= 0);
      const slot = sharing.indexOf(index);
      const offset = (slot - (sharing.length - 1) / 2) * 6;
      return (
        <span
          key={index}
          className={cn(
            "absolute -translate-x-1/2 -translate-y-[70%] transition-[left,top] duration-200 ease-out",
            index === active ? "z-10" : "z-0",
          )}
          style={{ left: `${x + offset}%`, top: `${y}%` }}
        >
          <KubikPixel
            shirt={shirts[index] ?? "V"}
            className={cn(
              "drop-shadow-md",
              index === active
                ? "size-12 animate-[map-float_1.6s_ease-in-out_infinite]"
                : "size-9",
            )}
          />
        </span>
      );
    })}
  </div>
);
