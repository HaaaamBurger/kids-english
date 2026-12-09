"use client";

import { Eye, EyeOff, Maximize, Minimize, Play, RotateCcw, SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { KubikPixel, type KubikMood } from "@/components/kubik-pixel";
import { cn } from "@/lib/cn";
import type { GameResult } from "@/lib/teacher-store";
import {
  gapPieces,
  isCompleteTask,
  matchesAnswer,
  youtubeIdOf,
  type LessonVideo,
  type VideoChoiceTask,
  type VideoGapsTask,
  type VideoStopTask,
} from "@/lib/video-quiz";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "../../../_ui";
import {
  AnswerTile,
  NEXT_AFTER_RIGHT_MS,
  NEXT_AFTER_WRONG_MS,
  RIGHT_PRAISE,
  type TileState,
} from "./games";

/* The few parts of the YouTube IFrame API this game uses. */
export type YouTubePlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getIframe: () => HTMLIFrameElement;
  destroy: () => void;
};
export type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: {
      host: string;
      videoId: string;
      playerVars: Record<string, number>;
      events: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: () => void;
      };
    },
  ) => YouTubePlayer;
};
declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const ENDED = 0;
const CHECK_TIME_MS = 250;
// With no stop before it, "watch again" goes back this many seconds.
const REPLAY_FIRST_SECONDS = 20;
const subscribeFullscreen = (onChange: () => void) => {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
};
const isFullscreen = () => document.fullscreenElement !== null;
const canGoFullscreen = () => document.fullscreenEnabled;
const never = () => false;

let apiPromise: Promise<YouTubeApi> | null = null;

/** YouTube's own start/end, so a long compilation plays only the chosen part. */
export const clipVars = (video: LessonVideo) => ({
  ...(video.start ? { start: Math.floor(video.start) } : {}),
  ...(video.end ? { end: Math.ceil(video.end) } : {}),
});

/** Past the chosen end: the video counts as finished even if YouTube keeps playing. */
export const pastClipEnd = (video: LessonVideo, now: number) =>
  video.end !== undefined && now >= video.end;

export const loadYouTubeApi = () => {
  apiPromise ??= new Promise<YouTubeApi>((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      apiPromise = null;
      reject(new Error("youtube"));
    };
    document.head.append(script);
  });
  return apiPromise;
};

type Step =
  | { kind: "choice"; task: VideoChoiceTask }
  | { kind: "gaps"; task: VideoGapsTask };

type Props = {
  video: LessonVideo;
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

export const VideoQuizGame = ({ video, onFinish }: Props) => {
  const videoId = youtubeIdOf(video.url);
  const tasks = video.tasks.filter(isCompleteTask);
  const stops = tasks
    .filter((task): task is VideoStopTask => task.kind === "stop")
    .toSorted((a, b) => a.at - b.at);
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fullscreen = useSyncExternalStore(subscribeFullscreen, isFullscreen, never);
  const fullscreenAllowed = useSyncExternalStore(subscribeFullscreen, canGoFullscreen, never);
  const playerRef = useRef<YouTubePlayer | null>(null);
  // The ref is for the timer, the state for the screen.
  const askedRef = useRef(new Set<string>());
  const endedRef = useRef(false);
  // The stop being watched again: it waits until the video is back before it.
  const replayRef = useRef<VideoStopTask | null>(null);
  const [asked, setAsked] = useState<string[]>([]);
  const [stop, setStop] = useState<VideoStopTask | null>(null);
  const [ended, setEndedState] = useState(false);
  const setEnded = () => {
    endedRef.current = true;
    setEndedState(true);
  };
  const [broken, setBroken] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0, mistakes: [] as string[] });
  const [afterIndex, setAfterIndex] = useState(0);

  useEffect(() => {
    if (!videoId || !hostRef.current) return;
    const host = hostRef.current;
    const mount = document.createElement("div");
    host.append(mount);
    let timer = 0;
    let cancelled = false;
    loadYouTubeApi()
      .then((api) => {
        if (cancelled) return;
        playerRef.current = new api.Player(mount, {
          host: "https://www.youtube-nocookie.com",
          videoId,
          // fs: 0 — YouTube's own full screen would hide the questions; ours keeps them.
          playerVars: { rel: 0, playsinline: 1, modestbranding: 1, fs: 0, ...clipVars(video) },
          events: {
            onReady: () => {
              const frame = playerRef.current?.getIframe();
              if (frame) frame.title = "Відео";
            },
            onStateChange: (event) => {
              if (event.data === ENDED) setEnded();
            },
            onError: () => setBroken(true),
          },
        });
        timer = window.setInterval(() => {
          const player = playerRef.current;
          if (!player?.getCurrentTime || endedRef.current) return;
          const now = player.getCurrentTime();
          if (pastClipEnd(video, now) && !stops.some((item) => item.at <= now && !askedRef.current.has(item.id))) {
            player.pauseVideo();
            setEnded();
            return;
          }
          if (replayRef.current && now < replayRef.current.at) replayRef.current = null;
          const due = stops.find(
            (item) =>
              item.at <= now &&
              !askedRef.current.has(item.id) &&
              item.id !== replayRef.current?.id,
          );
          if (!due) return;
          askedRef.current.add(due.id);
          setAsked([...askedRef.current]);
          player.pauseVideo();
          setStop(due);
        }, CHECK_TIME_MS);
      })
      .catch(() => setBroken(true));
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      playerRef.current?.destroy();
      playerRef.current = null;
      host.replaceChildren();
    };
    // The video and its stops don't change while the game is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  // After the video: stops the child skipped past, then the questions, then the texts with gaps.
  const afterSteps: Step[] = [
    ...stops
      .filter((item) => !asked.includes(item.id))
      .map((task) => ({ kind: "choice" as const, task })),
    ...tasks.flatMap((task): Step[] =>
      task.kind === "after"
        ? [{ kind: "choice", task }]
        : task.kind === "gaps"
          ? [{ kind: "gaps", task }]
          : [],
    ),
  ];

  const addScore = (correct: number, total: number, missed: string[]) => {
    const next = {
      correct: score.correct + correct,
      total: score.total + total,
      mistakes: [...score.mistakes, ...missed],
    };
    setScore(next);
    return next;
  };

  const nextAfter = (next: typeof score) => {
    if (afterIndex + 1 >= afterSteps.length) {
      onFinish(next);
      return;
    }
    setAfterIndex(afterIndex + 1);
  };

  const replayStop = (task: VideoStopTask) => {
    const player = playerRef.current;
    if (!player) return;
    const before = stops.filter((item) => item.at < task.at).at(-1);
    replayRef.current = task;
    askedRef.current.delete(task.id);
    setAsked([...askedRef.current]);
    setStop(null);
    player.seekTo(before?.at ?? Math.max(video.start ?? 0, task.at - REPLAY_FIRST_SECONDS), true);
    player.playVideo();
  };

  const finishVideo = () => {
    playerRef.current?.pauseVideo();
    setEnded();
  };

  const afterStep = ended ? afterSteps[afterIndex] : undefined;

  // The video ran to its end with every question answered: nothing is left, the game is over.
  const nothingLeft = ended && afterSteps.length === 0 && !stop;
  const finishedRef = useRef(false);
  useEffect(() => {
    if (!nothingLeft || finishedRef.current) return;
    finishedRef.current = true;
    onFinish(score);
  }, [nothingLeft, onFinish, score]);
  const choice = stop ?? (afterStep?.kind === "choice" ? afterStep.task : null);

  // The text with gaps is under the video: leave full screen so the child can type.
  const onGaps = afterStep?.kind === "gaps";
  useEffect(() => {
    if (onGaps && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, [onGaps]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void stageRef.current?.requestFullscreen().catch(() => {});
  };

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div
        ref={stageRef}
        className="flex w-full max-w-5xl flex-col overflow-hidden rounded-[26px] border-4 border-b-[10px] border-ink/80 bg-ink [&:fullscreen]:max-w-none [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
      >
        <div className="relative flex min-h-0 flex-col [:fullscreen_&]:flex-1">
          {videoId ? (
            <div
              ref={hostRef}
              className="aspect-video w-full [&>iframe]:size-full [:fullscreen_&]:aspect-auto [:fullscreen_&]:flex-1"
            />
          ) : (
            <p className="p-6 text-center font-display text-xl font-bold text-white">
              Відео не знайдено. Скажи вчительці 🙂
            </p>
          )}
          {stop ? (
            <ChoiceOverlay
              key={stop.id}
              task={stop}
              onReplay={stop.at >= 1 ? () => replayStop(stop) : undefined}
              onDone={(right) => {
                addScore(right ? 1 : 0, 1, right ? [] : [stop.question]);
                setStop(null);
                playerRef.current?.playVideo();
              }}
            />
          ) : afterStep?.kind === "choice" ? (
            <ChoiceOverlay
              key={afterStep.task.id}
              task={afterStep.task}
              covered
              onDone={(right) =>
                nextAfter(addScore(right ? 1 : 0, 1, right ? [] : [afterStep.task.question]))
              }
            />
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          {!choice && !ended && (
            <p className="font-display text-xl font-bold text-white">
              {broken ? "Відео не відкрилось 😕" : "Дивись уважно! 👀"}
            </p>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-3">
            {fullscreenAllowed && videoId && !broken && !onGaps && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className={cn(GAME_BUTTON_WHITE, "px-4 py-2 text-lg")}
              >
                {fullscreen ? (
                  <Minimize aria-hidden="true" className="size-5" strokeWidth={2.75} />
                ) : (
                  <Maximize aria-hidden="true" className="size-5" strokeWidth={2.75} />
                )}
                {fullscreen ? "Згорнути" : "На весь екран"}
              </button>
            )}
            {!choice && !ended && (
              <button
                type="button"
                onClick={finishVideo}
                className={cn(
                  broken ? GAME_BUTTON_PRIMARY : GAME_BUTTON_WHITE,
                  "px-4 py-2 text-lg",
                )}
              >
                <Play aria-hidden="true" className="size-5 fill-current" />
                {broken ? "До завдань" : "Я подивився(-лась)"}
              </button>
            )}
          </div>
        </div>
      </div>

      {afterStep?.kind === "gaps" && (
        <GapsStep
          key={afterStep.task.id}
          task={afterStep.task}
          onDone={(correct, total, missed) =>
            nextAfter(addScore(correct, total, missed))
          }
        />
      )}
    </div>
  );
};

/*
  The question over the video, like in a cartoon quiz: the question on a dark strip on top,
  the answers in the middle. On a phone there's no room, so it goes under the video.
*/
const ChoiceOverlay = ({
  task,
  onDone,
  onReplay,
  covered = false,
}: {
  task: VideoChoiceTask;
  onDone: (right: boolean) => void;
  onReplay?: () => void;
  /** After the video: hide YouTube's end screen completely. */
  covered?: boolean;
}) => {
  const [picked, setPicked] = useState<number | null>(null);
  // A typed stop: what the child wrote, and whether it was checked yet.
  const [written, setWritten] = useState("");
  const [checked, setChecked] = useState(false);
  const [hidden, setHidden] = useState(false);
  const typed = task.typed;
  const answered = typed === undefined ? picked !== null : checked;
  const isRight =
    typed === undefined ? picked === task.answer : matchesAnswer(written, typed);
  const rightAnswer =
    typed === undefined ? task.options[task.answer] : typed.split("/")[0];
  const mood: KubikMood = !answered ? "idle" : isRight ? "happy" : "oops";

  const finish = (right: boolean) =>
    window.setTimeout(
      () => onDone(right),
      right ? NEXT_AFTER_RIGHT_MS : NEXT_AFTER_WRONG_MS,
    );

  const choose = (index: number) => {
    if (picked !== null) return;
    setPicked(index);
    finish(index === task.answer);
  };

  const check = () => {
    if (checked || typed === undefined || !written.trim()) return;
    setChecked(true);
    finish(matchesAnswer(written, typed));
  };

  const tileState = (index: number): TileState => {
    if (picked === null) return "idle";
    if (index === task.answer) return isRight ? "right" : "reveal";
    return index === picked ? "wrong" : "faded";
  };

  const feedback = !answered
    ? ""
    : isRight
      ? RIGHT_PRAISE[task.id.length % RIGHT_PRAISE.length]
      : `Майже! Правильно: ${rightAnswer}`;

  if (hidden) {
    return (
      <div className="flex justify-end p-3 sm:pointer-events-none sm:absolute sm:inset-0 sm:items-end">
        <button
          type="button"
          onClick={() => setHidden(false)}
          className={cn(GAME_BUTTON_WHITE, "pointer-events-auto px-4 py-2 text-lg")}
        >
          <Eye aria-hidden="true" className="size-5" strokeWidth={2.75} />
          Показати питання
        </button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col sm:absolute sm:inset-0 sm:overflow-y-auto",
        covered ? "sm:bg-ink/90" : "sm:bg-ink/35",
      )}
    >
      <div className="flex items-center gap-3 bg-ink/85 px-4 py-3 sm:px-6">
        <KubikPixel
          mood={mood}
          className={cn(
            "size-12 shrink-0 sm:size-14 [:fullscreen_&]:size-20",
            mood === "happy" && "animate-[bounce_0.6s_ease-in-out_1]",
          )}
        />
        <p
          lang="en"
          className="font-display text-2xl font-bold text-white sm:text-3xl [:fullscreen_&]:text-5xl"
        >
          {task.question}
        </p>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4">
        {typed === undefined ? (
          <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2 [:fullscreen_&]:max-w-4xl">
            {task.options.map((option, index) => (
              <AnswerTile
                key={`${index}-${option}`}
                index={index}
                label={option}
                disabled={picked !== null}
                onClick={() => choose(index)}
                state={tileState(index)}
              />
            ))}
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              check();
            }}
            className="flex w-full max-w-2xl items-center gap-2 sm:gap-3 [:fullscreen_&]:max-w-4xl"
          >
            <input
              value={written}
              onChange={(event) => setWritten(event.target.value)}
              readOnly={checked}
              aria-label="Твоя відповідь"
              lang="en"
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Type…"
              className={cn(
                "min-w-0 flex-1 rounded-[20px] border-[3px] border-b-8 px-3 py-3 font-display text-xl font-bold text-ink placeholder:text-ink-muted focus:shadow-focus focus:outline-none sm:px-5 sm:text-3xl [:fullscreen_&]:text-5xl",
                !checked
                  ? "border-ink/15 bg-surface-card"
                  : isRight
                    ? "border-lime-700/60 bg-lime-100"
                    : "border-ink-danger/60 bg-surface-muted",
              )}
            />
            {!checked && (
              <button
                type="submit"
                disabled={!written.trim()}
                aria-label="Перевірити"
                className={cn(
                  GAME_BUTTON_PRIMARY,
                  "size-14 shrink-0 rounded-full disabled:opacity-60 sm:size-[72px]",
                )}
              >
                <SendHorizontal aria-hidden="true" className="size-7 sm:size-8" strokeWidth={2.75} />
              </button>
            )}
          </form>
        )}
        <p
          role="status"
          className={cn(
            "min-h-10 rounded-full px-5 py-1 font-display text-2xl font-bold text-ink",
            feedback && "bg-surface-card",
          )}
        >
          {feedback}
        </p>
      </div>
      {!answered && (onReplay || !covered) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4">
          {onReplay ? (
            <button
              type="button"
              onClick={onReplay}
              className={cn(GAME_BUTTON_WHITE, "px-4 py-2 text-lg")}
            >
              <RotateCcw aria-hidden="true" className="size-5" strokeWidth={2.75} />
              Подивитись ще раз
            </button>
          ) : (
            <span />
          )}
          {!covered && (
            <button
              type="button"
              onClick={() => setHidden(true)}
              className={cn(GAME_BUTTON_WHITE, "px-4 py-2 text-lg")}
            >
              <EyeOff aria-hidden="true" className="size-5" strokeWidth={2.75} />
              Сховати
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const GapsStep = ({
  task,
  onDone,
}: {
  task: VideoGapsTask;
  onDone: (correct: number, total: number, missed: string[]) => void;
}) => {
  const pieces = gapPieces(task.text);
  const gaps = pieces.flatMap((piece, index) =>
    piece.kind === "gap" && piece.answer ? [{ index, answer: piece.answer }] : [],
  );
  const [values, setValues] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const rightAt = (index: number, answer: string) =>
    matchesAnswer(values[index] ?? "", answer);
  const correct = gaps.filter((gap) => rightAt(gap.index, gap.answer)).length;

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-5">
      <p className="font-display text-2xl font-bold text-ink">
        Послухай і впиши слова ✏️
      </p>
      <p
        lang="en"
        className="w-full rounded-[24px] border-[3px] border-b-[6px] border-brand-200 bg-brand-50 px-6 py-5 text-2xl leading-[2.4] whitespace-pre-line text-ink"
      >
        {pieces.map((piece, index) => {
          if (piece.kind === "text") return <span key={index}>{piece.text}</span>;
          if (!piece.answer) return null;
          const right = checked && rightAt(index, piece.answer);
          const wrong = checked && !right;
          const number = gaps.findIndex((gap) => gap.index === index) + 1;
          return (
            <span key={index} className="inline-flex items-baseline gap-1">
              <input
                value={values[index] ?? ""}
                onChange={(event) =>
                  setValues((prev) => ({ ...prev, [index]: event.target.value }))
                }
                readOnly={checked}
                aria-label={`Пропуск ${number}`}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                style={{ width: `${Math.max(piece.answer.length, 4) + 2}ch` }}
                className={cn(
                  "mx-1 rounded-[12px] border-[3px] border-b-[5px] bg-surface-card px-2 py-0.5 text-center font-display text-2xl font-bold text-ink focus:shadow-focus focus:outline-none",
                  right
                    ? "border-lime-700/60 bg-lime-100"
                    : wrong
                      ? "border-ink-danger/60 bg-surface-muted"
                      : "border-brand-300",
                )}
              />
              {wrong && (
                <span className="font-display text-xl font-bold text-lime-700">
                  {piece.answer.split("/")[0]}
                </span>
              )}
            </span>
          );
        })}
      </p>
      {checked ? (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <p role="status" className="font-display text-2xl font-bold text-ink">
            ⭐ {correct} з {gaps.length}
          </p>
          <button
            type="button"
            autoFocus
            onClick={() =>
              onDone(
                correct,
                gaps.length,
                gaps
                  .filter((gap) => !rightAt(gap.index, gap.answer))
                  .map((gap) => gap.answer),
              )
            }
            className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-2xl")}
          >
            Далі
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setChecked(true)}
          className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-2xl")}
        >
          Перевірити
        </button>
      )}
    </div>
  );
};
