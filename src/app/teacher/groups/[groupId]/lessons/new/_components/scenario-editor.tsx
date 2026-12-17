"use client";

import { Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { CheckMark } from "@/components/ui/check-mark";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import {
  dialogueToText,
  parseBookPages,
  parseDialogueLines,
  SCENARIO_STAGES,
  type ScenarioStageId,
} from "@/lib/lesson-scenario";
import type { LessonSong } from "@/lib/song";
import type {
  HomeworkReview,
  LessonScenario,
  Material,
} from "@/lib/teacher-store";
import { SongEditor, type SongDraft } from "./song-editor";

/** What the form keeps while editing: a switched-off stage keeps its fields in case it comes back. */
export type ScenarioDraft = {
  warmupOn: boolean;
  flashcards: boolean;
  /** Word topic of the warm-up cards; "" means all the lesson's words. */
  wordGroupId: string;
  warmupLinkId: string;
  songOn: boolean;
  song: SongDraft;
  /** Extra songs the editor doesn't edit (a ready lesson's videos): kept as they are. */
  moreSongs: LessonSong[];
  explainOn: boolean;
  grammar: boolean;
  bookPages: string;
  speakingOn: boolean;
  questions: string[];
  dialogueSituation: string;
  /** One line per reply: «Anna: Hello!». */
  dialogueText: string;
  exitOn: boolean;
  exitTask: string;
  /** «Ваше ДЗ» notes the editor doesn't edit yet: kept as they are. */
  homeworkReview: HomeworkReview[];
};

export const SCENARIO_MAX_QUESTIONS = 10;
const MAX_QUESTIONS = SCENARIO_MAX_QUESTIONS;
export const SCENARIO_EXIT_MAX_LENGTH = 160;
const EXIT_TASK_MAX_LENGTH = SCENARIO_EXIT_MAX_LENGTH;
const DIALOGUE_MAX_LENGTH = 1500;

export const toScenarioDraft = (
  scenario: LessonScenario | undefined,
): ScenarioDraft => ({
  warmupOn: Boolean(scenario?.warmup),
  flashcards: scenario?.warmup?.flashcards ?? true,
  wordGroupId: scenario?.warmup?.wordGroupId ?? "",
  warmupLinkId: scenario?.warmup?.link?.id ?? "",
  songOn: Boolean(scenario?.song),
  song: {
    title: scenario?.song?.title ?? "",
    url: scenario?.song?.url ?? "",
    lyrics: scenario?.song?.lyrics ?? "",
    words: scenario?.song?.words ?? [],
    opensOnYouTube: scenario?.song?.opensOnYouTube,
  },
  moreSongs: scenario?.moreSongs ?? [],
  explainOn: Boolean(scenario?.explain),
  grammar: scenario?.explain?.grammar ?? true,
  bookPages: scenario?.explain?.bookPages ?? "",
  speakingOn: Boolean(scenario?.speaking),
  questions: scenario?.speaking?.questions ?? [],
  dialogueSituation: scenario?.speaking?.dialogue?.situation ?? "",
  dialogueText: dialogueToText(scenario?.speaking?.dialogue?.lines ?? []),
  exitOn: Boolean(scenario?.exitTask),
  exitTask: scenario?.exitTask ?? "",
  homeworkReview: scenario?.homeworkReview ?? [],
});

/** Only the stages that are on and have something to show; undefined when there are none. */
export const fromScenarioDraft = (
  draft: ScenarioDraft,
  materials: Material[],
  hasGrammar: boolean,
): LessonScenario | undefined => {
  const link = materials.find((material) => material.id === draft.warmupLinkId);
  const bookPages =
    parseBookPages(draft.bookPages).length > 0
      ? draft.bookPages.trim()
      : undefined;
  const scenario: LessonScenario = {
    warmup:
      draft.warmupOn && (draft.flashcards || link)
        ? {
            flashcards: draft.flashcards,
            wordGroupId: (draft.flashcards && draft.wordGroupId) || undefined,
            link,
          }
        : undefined,
    song:
      draft.songOn && hasSong(draft.song)
        ? {
            title: draft.song.title.trim(),
            url: draft.song.url.trim() || undefined,
            opensOnYouTube: draft.song.opensOnYouTube,
            lyrics: draft.song.lyrics.trim(),
            words: draft.song.words,
          }
        : undefined,
    moreSongs:
      draft.songOn && draft.moreSongs.length > 0 ? draft.moreSongs : undefined,
    explain:
      draft.explainOn && ((draft.grammar && hasGrammar) || bookPages)
        ? { grammar: draft.grammar && hasGrammar, bookPages }
        : undefined,
    speaking: draft.speakingOn ? speakingOf(draft) : undefined,
    exitTask: draft.exitOn ? draft.exitTask.trim() || undefined : undefined,
    homeworkReview:
      draft.homeworkReview.length > 0 ? draft.homeworkReview : undefined,
  };
  return Object.values(scenario).some(Boolean) ? scenario : undefined;
};

/** A song is kept with its lyrics taken apart, or just a link to listen to (its words may come later). */
const hasSong = (song: SongDraft) =>
  Boolean(song.url.trim()) ||
  (Boolean(song.lyrics.trim()) && song.words.length > 0);

const speakingOf = (draft: ScenarioDraft): LessonScenario["speaking"] => {
  const lines = parseDialogueLines(draft.dialogueText);
  const dialogue =
    lines.length > 0
      ? { situation: draft.dialogueSituation.trim(), lines }
      : undefined;
  if (draft.questions.length === 0 && !dialogue) return undefined;
  return { questions: draft.questions, dialogue };
};

type ScenarioEditorProps = {
  draft: ScenarioDraft;
  onChange: (patch: Partial<ScenarioDraft>) => void;
  /** Links picked in the materials step: one can be the warm-up song. */
  materials: Material[];
  hasGrammar: boolean;
  gameCount: number;
  /** The lesson's word topics: the warm-up cards can go through one of them. */
  topics: { id: string; title: string; count: number }[];
};

export const ScenarioEditor = ({
  draft,
  onChange,
  materials,
  hasGrammar,
  gameCount,
  topics,
}: ScenarioEditorProps) => {
  const pages = parseBookPages(draft.bookPages);
  const linkStillThere = materials.some(
    (material) => material.id === draft.warmupLinkId,
  );

  return (
    <ol className="flex flex-col gap-3">
      <StageRow
        stage="warmup"
        checked={draft.warmupOn}
        onToggle={() => onChange({ warmupOn: !draft.warmupOn })}
        summary="Картки слів разом або пісня чи відео."
      >
        <ToggleLine
          id="scenario-flashcards"
          checked={draft.flashcards}
          onToggle={() => onChange({ flashcards: !draft.flashcards })}
          label="Картки слів уроку"
        />
        {draft.flashcards && topics.length > 0 && (
          <Field label="Слова для карток" htmlFor="scenario-warmup-words">
            <Select
              id="scenario-warmup-words"
              value={
                topics.some((topic) => topic.id === draft.wordGroupId)
                  ? draft.wordGroupId
                  : ""
              }
              onChange={(event) =>
                onChange({ wordGroupId: event.target.value })
              }
            >
              <option value="">Усі слова уроку</option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title} ({topic.count})
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field
          label="Пісня або відео"
          htmlFor="scenario-warmup-link"
          hint={
            materials.length === 0
              ? "Спершу додайте посилання в кроці 4, тоді його можна обрати тут."
              : "Відкриється кнопкою на екрані розминки."
          }
        >
          <Select
            id="scenario-warmup-link"
            value={linkStillThere ? draft.warmupLinkId : ""}
            onChange={(event) => onChange({ warmupLinkId: event.target.value })}
            disabled={materials.length === 0}
            aria-describedby="scenario-warmup-link-hint"
          >
            <option value="">Без посилання</option>
            {materials.map((material) => (
              <option key={material.id} value={material.id}>
                {material.title || material.url}
              </option>
            ))}
          </Select>
        </Field>
      </StageRow>

      <StageRow
        stage="song"
        checked={draft.songOn}
        onToggle={() => onChange({ songOn: !draft.songOn })}
        summary="Слухаємо пісню й розбираємо слова та сленг: переклад при наведенні, гра «знайди слово»."
      >
        <SongEditor
          draft={draft.song}
          onChange={(patch) => onChange({ song: { ...draft.song, ...patch } })}
        />
        <MoreSongsList
          songs={draft.moreSongs}
          onChange={(moreSongs) => onChange({ moreSongs })}
        />
      </StageRow>

      <StageRow
        stage="explain"
        checked={draft.explainOn}
        onToggle={() => onChange({ explainOn: !draft.explainOn })}
        summary="Граматика з таблицею і сторінки книги з вашого PDF."
      >
        <ToggleLine
          id="scenario-grammar"
          checked={draft.grammar && hasGrammar}
          disabled={!hasGrammar}
          onToggle={() => onChange({ grammar: !draft.grammar })}
          label={
            hasGrammar
              ? "Картка граматики уроку"
              : "Картка граматики (оберіть граматику в кроці 2)"
          }
        />
        <Field
          label="Сторінки книги"
          htmlFor="scenario-pages"
          hint={
            pages.length > 0
              ? `Сторінки: ${pages.join(", ")}. На уроці ви відкриєте свій PDF, файл нікуди не завантажується.`
              : "Наприклад 24, 26-27. Зберігаються лише номери, сам PDF ви відкриєте на уроці зі свого комп'ютера."
          }
        >
          <TextInput
            id="scenario-pages"
            value={draft.bookPages}
            onChange={(event) => onChange({ bookPages: event.target.value })}
            inputMode="numeric"
            autoComplete="off"
            placeholder="24, 26-27"
            aria-describedby="scenario-pages-hint"
          />
        </Field>
      </StageRow>

      <li className="flex items-center gap-4 rounded-[20px] border-2 border-line bg-surface-muted px-4 py-3">
        <StageEmoji stage="games" />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-ink">Ігри</p>
          <p className="text-sm text-ink-muted">
            {gameCount > 0
              ? `${gameCount} з кроку 3, у тому ж порядку.`
              : "Оберіть ігри в кроці 3."}
          </p>
        </div>
      </li>

      <StageRow
        stage="speaking"
        checked={draft.speakingOn}
        onToggle={() => onChange({ speakingOn: !draft.speakingOn })}
        summary="Питання на екрані, ви відмічаєте, хто відповів. І діалог-ситуація, яку діти розігрують."
      >
        <QuestionsEditor
          questions={draft.questions}
          onChange={(questions) => onChange({ questions })}
        />
        <Field
          label="Ситуація для діалогу"
          htmlFor="scenario-situation"
          hint="Українською, коротко: де і хто говорить."
        >
          <TextInput
            id="scenario-situation"
            value={draft.dialogueSituation}
            maxLength={EXIT_TASK_MAX_LENGTH}
            onChange={(event) =>
              onChange({ dialogueSituation: event.target.value })
            }
            autoComplete="off"
            placeholder="Ви на різдвяному ярмарку і вибираєте подарунок."
            aria-describedby="scenario-situation-hint"
          />
        </Field>
        <Field
          label="Діалог"
          htmlFor="scenario-dialogue"
          hint="Кожна репліка з нового рядка: «Ім'я: текст». На уроці репліки з'являються по одній."
        >
          <TextArea
            id="scenario-dialogue"
            rows={6}
            value={draft.dialogueText}
            maxLength={DIALOGUE_MAX_LENGTH}
            onChange={(event) => onChange({ dialogueText: event.target.value })}
            placeholder={
              "Anna: What do you want for Christmas?\nTom: I want a new bike!"
            }
            aria-describedby="scenario-dialogue-hint"
          />
        </Field>
      </StageRow>

      <StageRow
        stage="exit"
        checked={draft.exitOn}
        onToggle={() => onChange({ exitOn: !draft.exitOn })}
        summary="Останнє коротке завдання перед «Bye!»."
      >
        <Field
          label="Завдання"
          htmlFor="scenario-exit"
          hint={`До ${EXIT_TASK_MAX_LENGTH} символів.`}
        >
          <TextInput
            id="scenario-exit"
            value={draft.exitTask}
            maxLength={EXIT_TASK_MAX_LENGTH}
            onChange={(event) => onChange({ exitTask: event.target.value })}
            autoComplete="off"
            placeholder="Name three things in your kitchen."
            aria-describedby="scenario-exit-hint"
          />
        </Field>
      </StageRow>
    </ol>
  );
};

const stageOf = (id: ScenarioStageId) =>
  SCENARIO_STAGES.find((stage) => stage.id === id) ?? SCENARIO_STAGES[0];

const StageEmoji = ({ stage }: { stage: ScenarioStageId }) => (
  <span
    aria-hidden="true"
    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xl"
  >
    {stageOf(stage).emoji}
  </span>
);

type StageRowProps = {
  stage: ScenarioStageId;
  checked: boolean;
  onToggle: () => void;
  summary: string;
  children: ReactNode;
};

const StageRow = ({
  stage,
  checked,
  onToggle,
  summary,
  children,
}: StageRowProps) => {
  const inputId = `scenario-stage-${stage}`;
  return (
    <li
      className={cn(
        "rounded-[20px] border-2",
        checked ? "border-brand-500 bg-brand-50" : "border-line",
      )}
    >
      <label
        htmlFor={inputId}
        className="flex cursor-pointer items-center gap-4 rounded-[18px] px-4 py-3 has-focus-visible:shadow-focus"
      >
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="sr-only"
        />
        <StageEmoji stage={stage} />
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-ink">
            {stageOf(stage).title}
          </span>
          <span className="block text-sm text-ink-muted">{summary}</span>
        </span>
        <CheckMark checked={checked} />
      </label>
      {checked && (
        <div className="flex flex-col gap-4 border-t-2 border-brand-100 px-4 pt-4 pb-4">
          {children}
        </div>
      )}
    </li>
  );
};

type ToggleLineProps = {
  id: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
  label: string;
};

const ToggleLine = ({
  id,
  checked,
  disabled = false,
  onToggle,
  label,
}: ToggleLineProps) => (
  <label
    htmlFor={id}
    className="flex cursor-pointer items-center gap-3 rounded-[16px] border-2 border-line bg-surface-card px-3 py-2 has-checked:border-brand-500 has-disabled:cursor-not-allowed has-disabled:text-ink-subtle has-focus-visible:shadow-focus"
  >
    <input
      id={id}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={onToggle}
      className="sr-only"
    />
    <CheckMark checked={checked} />
    <span
      className={cn("font-bold", disabled ? "text-ink-subtle" : "text-ink")}
    >
      {label}
    </span>
  </label>
);

type QuestionsEditorProps = {
  questions: string[];
  onChange: (questions: string[]) => void;
};

const QuestionsEditor = ({ questions, onChange }: QuestionsEditorProps) => {
  const [draft, setDraft] = useState("");
  const isFull = questions.length >= MAX_QUESTIONS;

  const add = () => {
    const value = draft.trim();
    if (!value || isFull) return;
    onChange([...questions, value]);
    setDraft("");
  };

  return (
    <div>
      {questions.length > 0 && (
        <ol className="mb-2 flex flex-col gap-2">
          {questions.map((question, index) => (
            <li
              key={`${question}-${index}`}
              className="flex items-center gap-3 rounded-[16px] bg-surface-card px-4 py-2"
            >
              <span className="font-display font-bold text-ink-brand">
                {index + 1}.
              </span>
              <span lang="en" className="min-w-0 flex-1 text-ink">
                {question}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange(
                    questions.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
                aria-label={`Прибрати питання «${question}»`}
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
              </button>
            </li>
          ))}
        </ol>
      )}
      {questions.length === 0 && (
        <p id="scenario-question-hint" className="mb-2 text-sm text-ink-subtle">
          Без питань етап не з’явиться на уроці.
        </p>
      )}
      <div className="flex gap-2">
        <label htmlFor="scenario-question" className="sr-only">
          Нове питання
        </label>
        <div className="flex-1">
          <TextInput
            id="scenario-question"
            value={draft}
            disabled={isFull}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
            lang="en"
            placeholder={
              isFull
                ? `Щонайбільше ${MAX_QUESTIONS} питань`
                : "What's in your kitchen?"
            }
            autoComplete="off"
            aria-describedby={
              questions.length === 0 ? "scenario-question-hint" : undefined
            }
          />
        </div>
        <Button
          variant="secondary"
          onClick={add}
          disabled={isFull}
          className="h-12 shrink-0 py-0 text-base"
        >
          <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Додати
        </Button>
      </div>
    </div>
  );
};

type MoreSongsListProps = {
  songs: LessonSong[];
  onChange: (songs: LessonSong[]) => void;
};

/** A ready lesson's other songs on the same slide (shown as tabs): the teacher can take them out. */
const MoreSongsList = ({ songs, onChange }: MoreSongsListProps) => {
  if (songs.length === 0) return null;

  return (
    <div className="mt-4">
      <p className="text-sm font-bold text-ink">Ще пісні на цьому слайді</p>
      <p className="mb-2 text-sm text-ink-subtle">
        Діти перемикають їх вкладками над текстом пісні.
      </p>
      <ul className="flex flex-col gap-2">
        {songs.map((song, index) => (
          <li
            key={`${song.title}-${index}`}
            className="flex items-center gap-3 rounded-[16px] bg-surface-card px-4 py-2"
          >
            <span aria-hidden="true">🎵</span>
            <span lang="en" className="min-w-0 flex-1 font-bold text-ink">
              {song.title || song.url}
            </span>
            <button
              type="button"
              onClick={() =>
                onChange(songs.filter((_, itemIndex) => itemIndex !== index))
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Прибрати<span className="sr-only"> пісню «{song.title}»</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
