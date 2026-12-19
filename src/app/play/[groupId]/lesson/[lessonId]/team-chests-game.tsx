"use client";

import { Check, Eye, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { ChooseItem, GrammarTopic } from "@/lib/grammar-bank";
import type { GameResult } from "@/lib/teacher-store";
import { GAME_BUTTON_LIME, GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "../../../_ui";
import { shuffle, type WordItem } from "./games";
import { GapSentence } from "./grammar-games";
import { WordPrompt } from "./movement-games";

type TeamChestsGameProps = {
  items: WordItem[];
  topics: GrammarTopic[];
  rounds: number;
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

type Question = { kind: "word"; word: WordItem } | { kind: "grammar"; item: ChooseItem };

type Prize =
  | { kind: "crystals"; amount: number }
  | { kind: "double" }
  | { kind: "swap" }
  | { kind: "gift"; amount: number };

type Chest = { number: number; question: Question; prize: Prize };

type Team = { id: string; name: string; emoji: string; tone: string; crystals: number };

const TEAM_LOOKS: Omit<Team, "crystals">[] = [
  { id: "violet", name: "Фіолетові", emoji: "🟣", tone: "border-brand-600 bg-brand-100" },
  { id: "green", name: "Зелені", emoji: "🟢", tone: "border-mint-700 bg-mint-100" },
  { id: "blue", name: "Сині", emoji: "🔵", tone: "border-sky-700 bg-sky-100" },
  { id: "orange", name: "Помаранчеві", emoji: "🟠", tone: "border-peach-700 bg-peach-100" },
];
const TEAM_COUNTS = [2, 3, 4];

const MIN_CHESTS = 8;
const CHESTS_PER_ROW = 4;
/** Every fourth question is grammar when the lesson has some. */
const GRAMMAR_EVERY = 4;
const GIFT_AMOUNT = 10;
/** Prizes go round the board in this mix: mostly crystals, now and then a surprise. */
const PRIZE_MIX: Prize[] = [
  { kind: "crystals", amount: 10 },
  { kind: "crystals", amount: 20 },
  { kind: "double" },
  { kind: "crystals", amount: 30 },
  { kind: "crystals", amount: 20 },
  { kind: "gift", amount: GIFT_AMOUNT },
  { kind: "crystals", amount: 50 },
  { kind: "swap" },
];

const buildChests = (items: WordItem[], topics: GrammarTopic[], rounds: number): Chest[] => {
  const count = Math.max(MIN_CHESTS, Math.ceil(rounds / CHESTS_PER_ROW) * CHESTS_PER_ROW);
  const words = shuffle(items.filter((item) => item.translation));
  const sentences = shuffle(topics.flatMap((topic) => topic.choose));
  const prizes = shuffle(Array.from({ length: count }, (_, index) => PRIZE_MIX[index % PRIZE_MIX.length]));
  let wordsAsked = 0;

  return prizes.flatMap((prize, index) => {
    const sentence = sentences[Math.floor(index / GRAMMAR_EVERY)];
    const isGrammar = (index + 1) % GRAMMAR_EVERY === 0 && sentence;
    const word = words[wordsAsked % Math.max(words.length, 1)];
    if (!isGrammar) wordsAsked += 1;
    const question: Question | null = isGrammar
      ? { kind: "grammar", item: sentence }
      : word
        ? { kind: "word", word }
        : null;
    return prize && question ? [{ number: index + 1, question, prize }] : [];
  });
};

/** Doubling nothing or swapping zeros is no prize, so early in the game these chests give crystals. */
const CONSOLATION: Prize = { kind: "crystals", amount: 20 };
const prizeFor = (chest: Chest, team: Team, teams: Team[]): Prize => {
  if (chest.prize.kind === "double" && team.crystals === 0) return CONSOLATION;
  if (chest.prize.kind === "swap" && teams.every((item) => item.crystals === 0)) return CONSOLATION;
  return chest.prize;
};

const applyPrize = (teams: Team[], turn: number, prize: Prize, partnerId?: string): Team[] => {
  const mine = teams[turn];
  if (!mine) return teams;
  if (prize.kind === "crystals")
    return teams.map((team) => (team.id === mine.id ? { ...team, crystals: team.crystals + prize.amount } : team));
  if (prize.kind === "double")
    return teams.map((team) => (team.id === mine.id ? { ...team, crystals: team.crystals * 2 } : team));
  if (prize.kind === "gift") return teams.map((team) => ({ ...team, crystals: team.crystals + prize.amount }));
  const partner = teams.find((team) => team.id === partnerId);
  if (!partner) return teams;

  return teams.map((team) => {
    if (team.id === mine.id) return { ...team, crystals: partner.crystals };
    return team.id === partner.id ? { ...team, crystals: mine.crystals } : team;
  });
};

type Stage = "board" | "question" | "answer" | "prize";

/** «Командні скрині»: teams in turn pick a numbered chest, answer aloud, and the teacher opens it. */
export const TeamChestsGame = ({ items, topics, rounds, onFinish }: TeamChestsGameProps) => {
  const [chests] = useState(() => buildChests(items, topics, rounds));
  const [teams, setTeams] = useState<Team[]>([]);
  const [turn, setTurn] = useState(0);
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  const [currentNumber, setCurrentNumber] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>("board");
  const [mistakes, setMistakes] = useState<string[]>([]);

  const chest = chests.find((item) => item.number === currentNumber);
  const team = teams[turn];
  const openedCount = Object.keys(opened).length;
  const rightCount = Object.values(opened).filter(Boolean).length;

  if (teams.length === 0 || !team)
    return (
      <TeamSetup
        onStart={(count) => setTeams(TEAM_LOOKS.slice(0, count).map((look) => ({ ...look, crystals: 0 })))}
      />
    );

  const closeTurn = () => {
    setStage("board");
    setCurrentNumber(null);
    setTurn((turn + 1) % teams.length);
  };

  const judge = (isRight: boolean) => {
    if (!chest) return;
    setOpened({ ...opened, [chest.number]: isRight });
    if (isRight) {
      setStage("prize");
      return;
    }
    const missed = chest.question.kind === "word" ? chest.question.word.term : chest.question.item.answer;
    if (!mistakes.includes(missed)) setMistakes([...mistakes, missed]);
    closeTurn();
  };

  const takePrize = (partnerId?: string) => {
    if (chest) setTeams(applyPrize(teams, turn, prizeFor(chest, team, teams), partnerId));
    closeTurn();
  };

  const finish = () => onFinish({ correct: rightCount, total: openedCount, mistakes });
  const isOver = openedCount === chests.length;

  return (
    <div className="flex flex-col items-center gap-5">
      <TeamRow teams={teams} activeId={isOver ? null : team.id} />

      {isOver ? (
        <div className="flex flex-col items-center gap-4 rounded-[28px] bg-gold-100 px-10 py-8 text-center">
          <p className="font-display text-4xl font-bold text-ink">Усі скрині відкрито! 🎉</p>
          <p className="text-xl font-bold text-ink-muted">
            Разом ви зібрали 💎 {teams.reduce((sum, item) => sum + item.crystals, 0)}
          </p>
          <button type="button" onClick={finish} className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-xl")}>
            Далі
          </button>
        </div>
      ) : chest ? (
        <ChestCard
          chest={chest}
          prize={prizeFor(chest, team, teams)}
          stage={stage}
          team={team}
          rivals={teams.filter((item) => item.id !== team.id)}
          onShowAnswer={() => setStage("answer")}
          onJudge={judge}
          onTakePrize={takePrize}
        />
      ) : (
        <>
          <p role="status" className="font-display text-2xl font-bold text-ink">
            {team.emoji} {team.name}, обирайте скриню!
          </p>
          <ol className="grid w-full max-w-3xl grid-cols-4 gap-3">
            {chests.map((item) => (
              <li key={item.number}>
                <ChestTile
                  number={item.number}
                  outcome={opened[item.number]}
                  onOpen={() => {
                    setCurrentNumber(item.number);
                    setStage("question");
                  }}
                />
              </li>
            ))}
          </ol>
          {openedCount > 0 && (
            <button type="button" onClick={finish} className={cn(GAME_BUTTON_WHITE, "px-6 py-2 text-lg")}>
              Завершити гру
            </button>
          )}
        </>
      )}
    </div>
  );
};

const TeamSetup = ({ onStart }: { onStart: (count: number) => void }) => (
  <div className="flex flex-col items-center gap-5 rounded-[28px] bg-gold-100 px-8 py-10 text-center">
    <p className="font-display text-4xl font-bold text-ink">Скільки у нас команд?</p>
    <p className="max-w-xl text-lg font-semibold text-ink-muted">
      Команда обирає скриню й відповідає вголос. Правильно — забирає те, що всередині: кристали або сюрприз.
    </p>
    <div className="flex gap-4">
      {TEAM_COUNTS.map((count) => (
        <button
          key={count}
          type="button"
          onClick={() => onStart(count)}
          className={cn(GAME_BUTTON_PRIMARY, "size-24 text-4xl")}
        >
          {count}
          <span className="sr-only"> команди</span>
        </button>
      ))}
    </div>
  </div>
);

const TeamRow = ({ teams, activeId }: { teams: Team[]; activeId: string | null }) => (
  <ul className="flex w-full max-w-4xl gap-3">
    {teams.map((team) => (
      <li
        key={team.id}
        aria-current={team.id === activeId ? "true" : undefined}
        className={cn(
          "flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[20px] border-[3px] border-b-[7px] px-4 py-2 font-display text-xl font-bold text-ink transition-[transform,opacity]",
          team.tone,
          activeId && (team.id === activeId ? "-translate-y-1" : "opacity-60"),
        )}
      >
        <span className="truncate">
          <span aria-hidden="true">{team.emoji}</span> {team.name}
        </span>
        <span className="shrink-0 tabular-nums">
          <span aria-hidden="true">💎</span>
          <span className="sr-only">кристалів:</span> {team.crystals}
        </span>
      </li>
    ))}
  </ul>
);

type ChestTileProps = { number: number; outcome: boolean | undefined; onOpen: () => void };

const ChestTile = ({ number, outcome, onOpen }: ChestTileProps) => {
  if (outcome !== undefined)
    return (
      <span className="flex h-24 w-full items-center justify-center rounded-[20px] border-[3px] border-dashed border-ink/15 text-4xl opacity-60">
        <span aria-hidden="true">{outcome ? "💎" : "🕸️"}</span>
        <span className="sr-only">Скриня {number} вже відкрита</span>
      </span>
    );

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Скриня ${number}`}
      className="relative flex h-24 w-full flex-col overflow-hidden rounded-[20px] border-[3px] border-b-[9px] border-gold-800 bg-gold-600 font-display text-4xl font-bold text-ink transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1 active:border-b-[3px]"
    >
      <span aria-hidden="true" className="h-8 w-full border-b-4 border-gold-800 bg-gold-700" />
      <span className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-[14px] border-[3px] border-b-[6px] border-gold-700 bg-gold-100">
        {number}
      </span>
    </button>
  );
};

type ChestCardProps = {
  chest: Chest;
  prize: Prize;
  stage: Stage;
  team: Team;
  rivals: Team[];
  onShowAnswer: () => void;
  onJudge: (isRight: boolean) => void;
  onTakePrize: (partnerId?: string) => void;
};

const ChestCard = ({ chest, prize, stage, team, rivals, onShowAnswer, onJudge, onTakePrize }: ChestCardProps) => (
  <section
    aria-label={`Скриня ${chest.number}`}
    className="flex w-full max-w-3xl flex-col items-center gap-5 rounded-[28px] border-[3px] border-b-8 border-ink/15 bg-surface-muted p-6 text-center"
  >
    {stage === "prize" ? (
      <PrizeView prize={prize} team={team} rivals={rivals} onTake={onTakePrize} />
    ) : (
      <>
        <QuestionView question={chest.question} isAnswerShown={stage === "answer"} />
        {stage === "question" ? (
          <button type="button" onClick={onShowAnswer} className={cn(GAME_BUTTON_WHITE, "px-8 py-3 text-xl")}>
            <Eye aria-hidden="true" className="size-6" strokeWidth={2.5} />
            Показати відповідь
          </button>
        ) : (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => onJudge(true)}
              className={cn(GAME_BUTTON_LIME, "px-8 py-3 text-xl")}
            >
              <Check aria-hidden="true" className="size-6" strokeWidth={3} />
              Правильно
            </button>
            <button
              type="button"
              onClick={() => onJudge(false)}
              className={cn(GAME_BUTTON_WHITE, "px-8 py-3 text-xl")}
            >
              <X aria-hidden="true" className="size-6" strokeWidth={3} />
              Не вийшло
            </button>
          </div>
        )}
      </>
    )}
  </section>
);

const QuestionView = ({ question, isAnswerShown }: { question: Question; isAnswerShown: boolean }) => {
  if (question.kind === "grammar")
    return (
      <div>
        <p className="text-lg font-bold text-ink-muted">
          Яке слово пропущено?{" "}
          <span lang="en">
            ({[question.item.answer, ...question.item.wrong].toSorted((a, b) => a.localeCompare(b)).join(" / ")})
          </span>
        </p>
        <GapSentence item={question.item} filled={isAnswerShown ? question.item.answer : null} />
      </div>
    );

  return (
    <>
      <p className="text-lg font-bold text-ink-muted">Скажіть англійською</p>
      <p className="font-display text-5xl font-bold text-ink">{question.word.translation}</p>
      {isAnswerShown && <WordPrompt term={question.word.term} compact />}
    </>
  );
};

const PRIZE_TITLES: Record<Prize["kind"], string> = {
  crystals: "Кристали!",
  double: "Подвоєння! Ваші кристали ×2",
  swap: "Обмін! З ким міняєтесь кристалами?",
  gift: "Подарунок усім командам!",
};

type PrizeViewProps = { prize: Prize; team: Team; rivals: Team[]; onTake: (partnerId?: string) => void };

const PrizeView = ({ prize, team, rivals, onTake }: PrizeViewProps) => (
  <>
    <p aria-hidden="true" className="animate-[bounce_0.8s_ease-in-out_2] text-7xl">
      {prize.kind === "swap" ? "🔄" : prize.kind === "gift" ? "🎁" : prize.kind === "double" ? "✨" : "💎"}
    </p>
    <p role="status" className="font-display text-3xl font-bold text-ink">
      {PRIZE_TITLES[prize.kind]}
      {(prize.kind === "crystals" || prize.kind === "gift") && ` +${prize.amount}`}
    </p>
    <div className="flex flex-wrap justify-center gap-3">
      {prize.kind === "swap" &&
        rivals.map((rival) => (
          <button
            key={rival.id}
            type="button"
            onClick={() => onTake(rival.id)}
            className={cn(GAME_BUTTON_WHITE, "px-6 py-3 text-xl")}
          >
            {rival.emoji} {rival.name} · 💎 {rival.crystals}
          </button>
        ))}
      <button type="button" onClick={() => onTake()} className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-xl")}>
        {prize.kind === "swap" ? `Лишити свої (${team.crystals})` : "Забрати"}
      </button>
    </div>
  </>
);
