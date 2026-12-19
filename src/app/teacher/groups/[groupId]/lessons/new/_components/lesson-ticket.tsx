"use client";

import { ArrowDown, ArrowUp, BookOpen, CalendarDays, GripVertical, Shuffle, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sparkles } from "@/components/hero-doodles";
import { findGame, type GameId } from "@/lib/catalog/games";
import { cn } from "@/lib/cn";
import { interleaveGames, isSentenceGame } from "@/lib/lesson-plan";

const WORDS_SHOWN = 8;

type LessonTicketProps = {
  kindTitle: string;
  topic: string;
  day: string;
  words: string[];
  grammar: string[];
  gameIds: GameId[];
  onGamesChange: (ids: GameId[]) => void;
  onPickStep: (step: number) => void;
};

/** The lesson as it grows, beside every step: what it is about, its words, and the order of the games. */
export const LessonTicket = ({
  kindTitle,
  topic,
  day,
  words,
  grammar,
  gameIds,
  onGamesChange,
  onPickStep,
}: LessonTicketProps) => (
  <aside
    aria-label="Ваш урок"
    className="flex flex-col lg:sticky lg:top-4 lg:max-h-[calc(100vh-8rem)] overflow-hidden rounded-card border-2 border-brand-200 bg-surface-card"
  >
    <header className="relative shrink-0 overflow-hidden bg-brand-600 px-5 py-5 text-white">
      <Sparkles className="absolute -top-1 right-2 size-16 text-lime-300" />
      <p className="text-sm font-bold text-brand-100">{kindTitle}</p>
      <h2 className="mt-1 pr-10 font-display text-2xl leading-tight font-bold break-words">
        {topic || "Ще без назви"}
      </h2>
      <p className="mt-2 flex items-center gap-2 text-sm font-semibold">
        <CalendarDays aria-hidden="true" className="size-4" strokeWidth={2.5} />
        {day}
      </p>
    </header>
    <div className="flex flex-col gap-5 overflow-y-auto p-5">
      <TicketPart title="Слова" count={words.length} onEdit={() => onPickStep(2)}>
        {words.length === 0 ? (
          <TicketEmpty>Оберіть папку словника</TicketEmpty>
        ) : (
          <p lang="en" className="flex flex-wrap gap-1.5">
            {words.slice(0, WORDS_SHOWN).map((word) => (
              <span key={word} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-sm font-bold text-ink">
                {word}
              </span>
            ))}
            {words.length > WORDS_SHOWN && (
              <span lang="uk" className="px-1 py-0.5 text-sm font-bold text-ink-muted">
                і ще {words.length - WORDS_SHOWN}
              </span>
            )}
          </p>
        )}
        {grammar.length > 0 && (
          <p className="mt-3 flex items-start gap-2 text-sm font-bold text-ink">
            <BookOpen aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-600" strokeWidth={2.5} />
            <span lang="en">{grammar.join(" · ")}</span>
          </p>
        )}
      </TicketPart>
      <TicketPart title="План ігор" count={gameIds.length} onEdit={() => onPickStep(3)}>
        {gameIds.length === 0 ? (
          <TicketEmpty>Обрані ігри з’являться тут по порядку</TicketEmpty>
        ) : (
          <GamePlan gameIds={gameIds} onChange={onGamesChange} />
        )}
      </TicketPart>
    </div>
  </aside>
);

type TicketPartProps = { title: string; count: number; onEdit: () => void; children: ReactNode };

const TicketPart = ({ title, count, onEdit, children }: TicketPartProps) => (
  <section>
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="font-display font-bold text-ink">
        {title} <span className="text-ink-muted tabular-nums">{count}</span>
      </h3>
      <button
        type="button"
        onClick={onEdit}
        className="rounded-full px-2 py-0.5 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
      >
        Змінити<span className="sr-only">: {title.toLowerCase()}</span>
      </button>
    </div>
    {children}
  </section>
);

const TicketEmpty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-[14px] border-2 border-dashed border-line-strong px-3 py-3 text-sm text-ink-muted">
    {children}
  </p>
);

const moveItem = (ids: GameId[], from: number, to: number) => {
  const next = [...ids];
  const [item] = next.splice(from, 1);
  if (item) next.splice(to, 0, item);
  return next;
};

const PLAN_BUTTON =
  "flex size-7 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-30";

const planTone = (id: GameId) => {
  if (id === "flashcards") return "bg-sky-100 text-sky-700";
  return isSentenceGame(id) ? "bg-lime-300 text-ink" : "bg-brand-600 text-white";
};

type GamePlanProps = { gameIds: GameId[]; onChange: (ids: GameId[]) => void };

/** The order children play in: numbered, movable, with one click to alternate words and grammar. */
const GamePlan = ({ gameIds, onChange }: GamePlanProps) => {
  // Dragging starts only from the handle, so selecting text in a row still works.
  const [armed, setArmed] = useState<number | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const endDrag = () => {
    setArmed(null);
    setDragFrom(null);
    setDropAt(null);
  };
  const interleaved = interleaveGames(gameIds);
  const isMixed = interleaved.join() === gameIds.join();

  return (
    <>
      <ol className="flex flex-col gap-1.5">
        {gameIds.map((id, index) => {
          const title = findGame(id)?.title ?? id;
          return (
            <li
              key={id}
              draggable={armed === index}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                setDragFrom(index);
              }}
              onDragOver={(event) => {
                if (dragFrom === null) return;
                event.preventDefault();
                if (dropAt !== index) setDropAt(index);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragFrom !== null && dragFrom !== index) onChange(moveItem(gameIds, dragFrom, index));
                endDrag();
              }}
              onDragEnd={endDrag}
              className={cn(
                "flex items-center gap-1.5 rounded-[14px] border-2 bg-surface-card py-1.5 pr-1 transition-[opacity,border-color]",
                dragFrom === index && "opacity-40",
                dropAt === index && dragFrom !== index ? "border-dashed border-brand-500" : "border-line",
              )}
            >
              <span
                aria-hidden="true"
                title="Перетягніть, щоб змінити порядок"
                onPointerDown={() => setArmed(index)}
                onPointerUp={() => setArmed(null)}
                className="flex h-7 w-5 shrink-0 cursor-grab items-center justify-center text-ink-subtle hover:text-ink active:cursor-grabbing"
              >
                <GripVertical className="size-4" strokeWidth={2.5} />
              </span>
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold tabular-nums",
                  planTone(id),
                )}
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 text-sm leading-tight font-bold text-ink">{title}</span>
              <span className="flex shrink-0">
                <button
                  type="button"
                  onClick={() => onChange(moveItem(gameIds, index, index - 1))}
                  disabled={index === 0}
                  aria-label={`Вище: ${title}`}
                  className={PLAN_BUTTON}
                >
                  <ArrowUp aria-hidden="true" className="size-4" strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(moveItem(gameIds, index, index + 1))}
                  disabled={index === gameIds.length - 1}
                  aria-label={`Нижче: ${title}`}
                  className={PLAN_BUTTON}
                >
                  <ArrowDown aria-hidden="true" className="size-4" strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(gameIds.filter((item) => item !== id))}
                  aria-label={`Прибрати з плану: ${title}`}
                  className={cn(PLAN_BUTTON, "hover:bg-pink-100 hover:text-ink-danger")}
                >
                  <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      {!isMixed && (
        <button
          type="button"
          onClick={() => onChange(interleaved)}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Shuffle aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Чергувати слова й граматику
        </button>
      )}
    </>
  );
};
