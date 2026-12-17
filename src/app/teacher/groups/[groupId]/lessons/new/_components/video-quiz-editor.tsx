"use client";

import { Clapperboard, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import {
  formatTime,
  gapCount,
  parseTime,
  youtubeIdOf,
  type LessonVideo,
  type VideoTask,
} from "@/lib/video-quiz";

const OPTION_COUNT = 3;
const KIND_TITLES: Record<VideoTask["kind"], string> = {
  stop: "Зупинка з питанням",
  after: "Питання після відео",
  gaps: "Пропущені слова",
};

const newTask = (kind: VideoTask["kind"]): VideoTask => {
  const id = crypto.randomUUID();
  if (kind === "gaps") return { id, kind, text: "" };
  const base = {
    id,
    question: "",
    options: Array.from({ length: OPTION_COUNT }, () => ""),
    answer: 0,
  };
  return kind === "stop" ? { ...base, kind, at: 0 } : { ...base, kind };
};

type Props = {
  value: LessonVideo;
  onChange: (next: LessonVideo) => void;
  error?: string;
};

/** «Дивись і відповідай»: the YouTube link and the tasks, in the lesson form. */
export const VideoQuizEditor = ({ value, onChange, error }: Props) => {
  const videoId = youtubeIdOf(value.url);
  const updateTask = (id: string, patch: Partial<VideoTask>) =>
    onChange({
      ...value,
      tasks: value.tasks.map((task) =>
        task.id === id ? ({ ...task, ...patch } as VideoTask) : task,
      ),
    });

  return (
    <section
      aria-labelledby="video-quiz-title"
      className="mt-6 flex flex-col gap-4 rounded-[20px] border-2 border-sky-300 bg-surface-card p-4"
    >
      <h3
        id="video-quiz-title"
        className="flex items-center gap-2 font-display text-lg font-bold text-ink"
      >
        <Clapperboard aria-hidden="true" className="size-5 text-sky-700" />
        Дивись і відповідай
      </h3>
      {error && (
        <p
          id="video-quiz-error"
          role="alert"
          className="text-sm font-semibold text-ink-danger"
        >
          {error}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex flex-col gap-4">
          <Field label="Посилання на YouTube" htmlFor="video-quiz-url">
            <TextInput
              id="video-quiz-url"
              type="url"
              value={value.url}
              onChange={(event) =>
                onChange({ ...value, url: event.target.value })
              }
              placeholder="https://www.youtube.com/watch?v=…"
              autoComplete="off"
              aria-invalid={Boolean(value.url && !videoId)}
            />
          </Field>
          <div className="flex flex-wrap items-end gap-4">
            <ClipTime
              id="video-quiz-start"
              label="Показувати з"
              placeholder="0:00"
              seconds={value.start}
              onChange={(start) => onChange({ ...value, start })}
            />
            <ClipTime
              id="video-quiz-end"
              label="до"
              placeholder="кінця"
              seconds={value.end}
              onChange={(end) => onChange({ ...value, end })}
            />
            <p className="pb-2 text-sm text-ink-muted">
              Щоб показати лише шматок довгого відео.
            </p>
          </div>
        </div>
        {videoId && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`}
            title="Відео для гри"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            className="aspect-video w-full rounded-[14px] border-2 border-line"
          />
        )}
      </div>

      <ol className="flex flex-col gap-3">
        {value.tasks.map((task, index) => (
          <li
            key={task.id}
            className="flex flex-col gap-3 rounded-[16px] border-2 border-line bg-surface-muted p-3"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-ink">
                {index + 1}. {KIND_TITLES[task.kind]}
              </p>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    tasks: value.tasks.filter((item) => item.id !== task.id),
                  })
                }
                aria-label={`Видалити завдання ${index + 1}`}
                className="flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface-card hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
              >
                <Trash2
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2.5}
                />
              </button>
            </div>
            {task.kind === "gaps" ? (
              <Field
                label="Текст"
                htmlFor={`video-task-${task.id}`}
                hint={`Пропущені слова — у [дужках]. Пропусків: ${gapCount(task.text)}`}
              >
                <TextArea
                  id={`video-task-${task.id}`}
                  lang="en"
                  value={task.text}
                  onChange={(event) =>
                    updateTask(task.id, { text: event.target.value })
                  }
                  placeholder={"Head, [shoulders], knees and [toes]"}
                  className="min-h-24"
                  aria-describedby={`video-task-${task.id}-hint`}
                />
              </Field>
            ) : (
              <>
                <div className="flex flex-wrap items-end gap-3">
                  {task.kind === "stop" && (
                    <StopTime
                      id={`video-time-${task.id}`}
                      seconds={task.at}
                      onChange={(at) => updateTask(task.id, { at })}
                    />
                  )}
                  <div className="min-w-56 flex-1">
                    <Field label="Питання" htmlFor={`video-q-${task.id}`}>
                      <TextInput
                        id={`video-q-${task.id}`}
                        lang="en"
                        value={task.question}
                        onChange={(event) =>
                          updateTask(task.id, { question: event.target.value })
                        }
                        placeholder="What colour is the cat?"
                        autoComplete="off"
                      />
                    </Field>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    id={`video-mode-${task.id}`}
                    className="text-sm font-bold text-ink"
                  >
                    Діти
                  </span>
                  <div
                    role="group"
                    aria-labelledby={`video-mode-${task.id}`}
                    className="flex rounded-full border-2 border-line bg-surface-card p-1"
                  >
                    {(
                      [
                        ["choice", "вибирають"],
                        ["typed", "пишуть"],
                      ] as const
                    ).map(([mode, label]) => {
                      const active =
                        (task.typed !== undefined) === (mode === "typed");
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            updateTask(task.id, {
                              typed:
                                mode === "typed"
                                  ? (task.typed ?? "")
                                  : undefined,
                            })
                          }
                          className={cn(
                            "rounded-full px-4 py-1.5 text-sm font-bold focus-visible:outline-none focus-visible:shadow-focus",
                            active
                              ? "bg-sky-700 text-white"
                              : "text-ink hover:bg-surface-muted",
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {task.typed !== undefined ? (
                  <Field
                    label="Правильна відповідь"
                    htmlFor={`video-typed-${task.id}`}
                    hint={"Кілька варіантів — через «/»: is making/'s making"}
                  >
                    <TextInput
                      id={`video-typed-${task.id}`}
                      lang="en"
                      value={task.typed}
                      onChange={(event) =>
                        updateTask(task.id, { typed: event.target.value })
                      }
                      placeholder="is making/'s making"
                      autoComplete="off"
                      aria-describedby={`video-typed-${task.id}-hint`}
                    />
                  </Field>
                ) : (
                  <fieldset className="grid gap-2 sm:grid-cols-3">
                    <legend className="mb-2 text-sm font-bold text-ink">
                      Варіанти · позначте правильний
                    </legend>
                    {task.options.map((option, optionIndex) => (
                      <div
                        key={optionIndex}
                        className={cn(
                          "flex items-center gap-2 rounded-[14px] border-2 bg-surface-card px-2",
                          task.answer === optionIndex
                            ? "border-lime-500"
                            : "border-line",
                        )}
                      >
                        <input
                          type="radio"
                          name={`video-answer-${task.id}`}
                          checked={task.answer === optionIndex}
                          onChange={() =>
                            updateTask(task.id, { answer: optionIndex })
                          }
                          aria-label={`Правильний — варіант ${optionIndex + 1}`}
                          className="size-5 shrink-0 accent-lime-600"
                        />
                        <input
                          lang="en"
                          value={option}
                          onChange={(event) =>
                            updateTask(task.id, {
                              options: task.options.map((item, i) =>
                                i === optionIndex ? event.target.value : item,
                              ),
                            })
                          }
                          aria-label={`Варіант ${optionIndex + 1}`}
                          autoComplete="off"
                          className="min-w-0 flex-1 bg-transparent py-2.5 font-semibold text-ink focus:outline-none"
                        />
                      </div>
                    ))}
                  </fieldset>
                )}
              </>
            )}
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-2">
        {(["stop", "after", "gaps"] as const).map((kind) => (
          <Button
            key={kind}
            variant="secondary"
            onClick={() =>
              onChange({ ...value, tasks: [...value.tasks, newTask(kind)] })
            }
            className="px-4 py-2 text-base"
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
            {KIND_TITLES[kind]}
          </Button>
        ))}
      </div>
    </section>
  );
};

/** "1:25": kept as typed while editing, saved as seconds once it reads as a time. */
const StopTime = ({
  id,
  seconds,
  onChange,
}: {
  id: string;
  seconds: number;
  onChange: (seconds: number) => void;
}) => {
  const [text, setText] = useState(() => formatTime(seconds));
  const invalid = parseTime(text) === null;
  return (
    <div className="w-28">
      <Field label="Хвилина" htmlFor={id}>
        <TextInput
          id={id}
          inputMode="numeric"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            const parsed = parseTime(event.target.value);
            if (parsed !== null) onChange(parsed);
          }}
          placeholder="1:25"
          autoComplete="off"
          aria-invalid={invalid}
          className="text-center tabular-nums"
        />
      </Field>
    </div>
  );
};

/** Start or end of the part to show: empty means "from the start" / "to the end". */
const ClipTime = ({
  id,
  label,
  placeholder,
  seconds,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  seconds: number | undefined;
  onChange: (seconds: number | undefined) => void;
}) => {
  const [text, setText] = useState(() =>
    seconds === undefined ? "" : formatTime(seconds),
  );
  const invalid = text.trim() !== "" && parseTime(text) === null;
  return (
    <div className="w-32">
      <Field label={label} htmlFor={id}>
        <TextInput
          id={id}
          inputMode="numeric"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (!event.target.value.trim()) onChange(undefined);
            const parsed = parseTime(event.target.value);
            if (parsed !== null) onChange(parsed);
          }}
          placeholder={placeholder}
          autoComplete="off"
          aria-invalid={invalid}
          className="text-center tabular-nums"
        />
      </Field>
    </div>
  );
};
