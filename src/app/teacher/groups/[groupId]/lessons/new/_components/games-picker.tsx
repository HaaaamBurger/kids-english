"use client";

import { useState } from "react";
import { GamePreview } from "@/components/game-preview";
import { Badge } from "@/components/ui/badge";
import { CheckMark } from "@/components/ui/check-mark";
import { Select } from "@/components/ui/field";
import {
  findGame,
  GAME_CATEGORIES,
  GAMES,
  type Game,
  type GameCategory,
  type GameId,
} from "@/lib/catalog/games";
import { cn } from "@/lib/cn";
import type { GameDifficulty, GameSettings } from "@/lib/teacher-store";
import { playsWords } from "@/lib/word-groups";

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  rounds: 10,
  difficulty: "group",
};
const DEFAULT_SECONDS_PER_ANSWER = 10;
const ROUND_OPTIONS = [5, 10, 15, 20];
const SECONDS_OPTIONS = [5, 10, 15, 20];
const DIFFICULTY_OPTIONS: { value: GameDifficulty; label: string }[] = [
  { value: "easier", label: "Легше за ціль" },
  { value: "group", label: "Як ціль групи" },
  { value: "harder", label: "Складніше" },
];

export const defaultSettingsFor = (game: Game): GameSettings =>
  game.timed
    ? { ...DEFAULT_GAME_SETTINGS, secondsPerAnswer: DEFAULT_SECONDS_PER_ANSWER }
    : DEFAULT_GAME_SETTINGS;

/** They play everything they are given: no rounds or difficulty to choose. */
const GAMES_WITHOUT_SETTINGS: GameId[] = [
  "video-quiz",
  "listening-story",
  "grammar-path",
];
/** Games that aren't built yet stay out of the form. */
const READY_GAMES = GAMES.filter((game) => !game.comingLater);
const TABS = GAME_CATEGORIES.filter((category) =>
  READY_GAMES.some((game) => game.category === category.id),
);

type GamesPickerProps = {
  gameIds: GameId[];
  isHomework: boolean;
  onToggle: (id: GameId) => void;
  settingsOf: (game: Game) => GameSettings;
  onSettingsChange: (game: Game, patch: Partial<GameSettings>) => void;
  topics: TopicOption[];
  describedBy?: string;
};

/** One kind of games at a time, so the teacher compares six cards and not twenty-six. */
export const GamesPicker = ({
  gameIds,
  isHomework,
  onToggle,
  settingsOf,
  onSettingsChange,
  topics,
  describedBy,
}: GamesPickerProps) => {
  const [category, setCategory] = useState<GameCategory>("words");
  const pickedIn = (id: GameCategory) =>
    gameIds.filter((gameId) => findGame(gameId)?.category === id).length;

  return (
    <fieldset aria-describedby={describedBy}>
      <legend className="sr-only">Ігри уроку</legend>
      <div
        id="games-first"
        tabIndex={-1}
        role="group"
        aria-label="Види ігор"
        className="mb-4 flex flex-wrap gap-2 focus-visible:outline-none"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={tab.id === category}
            onClick={() => setCategory(tab.id)}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-line px-3 py-1.5 text-sm font-bold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
          >
            {tab.title}
            {pickedIn(tab.id) > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-lime-300 text-xs text-ink tabular-nums">
                {pickedIn(tab.id)}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        {READY_GAMES.filter((game) => game.category === category).map(
          (game) => (
            <GameOption
              key={game.id}
              game={game}
              checked={gameIds.includes(game.id)}
              disabled={isHomework && game.liveOnly}
              disabledReason="Лише на живому уроці"
              onToggle={() => onToggle(game.id)}
              settings={settingsOf(game)}
              onSettingsChange={(patch) => onSettingsChange(game, patch)}
              topics={topics}
            />
          ),
        )}
      </div>
    </fieldset>
  );
};

type GameOptionProps = {
  game: Game;
  checked: boolean;
  disabled: boolean;
  disabledReason: string;
  onToggle: () => void;
  settings: GameSettings;
  onSettingsChange: (patch: Partial<GameSettings>) => void;
  topics: TopicOption[];
};

/** A word topic of the lesson as the game's "Слова" dropdown shows it. */
export type TopicOption = { id: string; title: string; count: number };

const GameOption = ({
  game,
  checked,
  disabled,
  disabledReason,
  onToggle,
  settings,
  onSettingsChange,
  topics,
}: GameOptionProps) => (
  <div
    className={cn(
      "flex h-full flex-col rounded-[20px] border-2 transition-[border-color,background-color]",
      disabled
        ? "border-line bg-surface-disabled"
        : "border-line hover:border-line-strong has-checked:border-brand-500 has-checked:bg-brand-50",
    )}
  >
    <label
      className={cn(
        "flex flex-1 flex-col gap-3 rounded-[18px] p-3 transition-transform",
        disabled
          ? "cursor-not-allowed"
          : "cursor-pointer active:scale-[0.99] has-focus-visible:shadow-focus",
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onToggle}
        className="sr-only"
      />
      <GamePreview id={game.id} category={game.category} muted={disabled} />
      <div className="flex items-start justify-between gap-2 px-1">
        <span className="flex flex-col gap-1">
          <span
            className={cn(
              "font-display font-bold",
              disabled ? "text-ink-muted" : "text-ink",
            )}
          >
            {game.title}
          </span>
          <span className="text-sm text-ink-muted">{game.description}</span>
        </span>
        {!disabled && <CheckMark checked={checked} />}
      </div>
      {(disabled || game.hasLiveMode || game.deviceAnswers) && (
        <span className="mt-auto flex flex-wrap gap-1 px-1">
          {disabled ? (
            <Badge>{disabledReason}</Badge>
          ) : (
            <>
              {game.hasLiveMode && (
                <Badge tone="sky">Є режим живого уроку</Badge>
              )}
              {game.deviceAnswers && (
                <Badge tone="sky">📱 Відповіді з пристроїв</Badge>
              )}
            </>
          )}
        </span>
      )}
    </label>
    {checked && !disabled && !GAMES_WITHOUT_SETTINGS.includes(game.id) && (
      <GameSettingsFields
        game={game}
        settings={settings}
        onChange={onSettingsChange}
        topics={topics}
      />
    )}
  </div>
);

type GameSettingsFieldsProps = {
  game: Game;
  settings: GameSettings;
  onChange: (patch: Partial<GameSettings>) => void;
  topics: TopicOption[];
};

/** Lives outside the card's <label> so using a dropdown never toggles the game off. */
const GameSettingsFields = ({
  game,
  settings,
  onChange,
  topics,
}: GameSettingsFieldsProps) => (
  <div className="grid grid-cols-2 gap-2 border-t-2 border-brand-100 px-3 pt-3 pb-3">
    {topics.length > 0 && playsWords(game) && (
      <div className="col-span-2">
        <SmallSelect
          id={`${game.id}-words`}
          label="Слова"
          value={
            topics.some((topic) => topic.id === settings.wordGroupId)
              ? (settings.wordGroupId ?? "")
              : ""
          }
          onChange={(value) => onChange({ wordGroupId: value || undefined })}
          options={[
            { value: "", label: "Усі слова уроку" },
            ...topics.map((topic) => ({
              value: topic.id,
              label: `${topic.title} (${topic.count})`,
            })),
          ]}
        />
      </div>
    )}
    <SmallSelect
      id={`${game.id}-rounds`}
      label="Раундів"
      value={String(settings.rounds)}
      onChange={(value) => onChange({ rounds: Number(value) })}
      options={ROUND_OPTIONS.map((count) => ({
        value: String(count),
        label: String(count),
      }))}
    />
    {game.timed ? (
      <SmallSelect
        id={`${game.id}-seconds`}
        label="Час на відповідь"
        value={String(settings.secondsPerAnswer ?? DEFAULT_SECONDS_PER_ANSWER)}
        onChange={(value) => onChange({ secondsPerAnswer: Number(value) })}
        options={SECONDS_OPTIONS.map((seconds) => ({
          value: String(seconds),
          label: `${seconds} с`,
        }))}
      />
    ) : (
      <SmallSelect
        id={`${game.id}-difficulty`}
        label="Складність"
        value={settings.difficulty}
        onChange={(value) => onChange({ difficulty: value as GameDifficulty })}
        options={DIFFICULTY_OPTIONS}
      />
    )}
    {game.timed && (
      <div className="col-span-2">
        <SmallSelect
          id={`${game.id}-difficulty`}
          label="Складність"
          value={settings.difficulty}
          onChange={(value) =>
            onChange({ difficulty: value as GameDifficulty })
          }
          options={DIFFICULTY_OPTIONS}
        />
      </div>
    )}
  </div>
);

type SmallSelectProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
};

const SmallSelect = ({
  id,
  label,
  value,
  onChange,
  options,
}: SmallSelectProps) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={id} className="px-1 text-xs font-bold text-ink-muted">
      {label}
    </label>
    <Select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="bg-surface-card py-2 text-sm"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  </div>
);
