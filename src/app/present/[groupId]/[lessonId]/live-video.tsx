"use client";

import { Check, Maximize, Minimize } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { GAME_BUTTON_LIME, GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "@/app/play/_ui";
import type { BoardPlayer } from "@/app/play/[groupId]/lesson/[lessonId]/board-game";
import { AnswerTile, type TileState } from "@/app/play/[groupId]/lesson/[lessonId]/games";
import {
  clipVars,
  ENDED,
  loadYouTubeApi,
  pastClipEnd,
  type YouTubePlayer,
} from "@/app/play/[groupId]/lesson/[lessonId]/video-game";
import { GroupAvatar } from "@/components/group-avatar";
import { KubikPixel } from "@/components/kubik-pixel";
import { cn } from "@/lib/cn";
import type { LiveMessage, LiveQuestion } from "@/lib/live-room";
import type { GameResult } from "@/lib/teacher-store";
import {
  isCompleteTask,
  matchesAnswer,
  youtubeIdOf,
  type LessonVideo,
  type VideoAfterTask,
  type VideoChoiceTask,
  type VideoStopTask,
} from "@/lib/video-quiz";
import type { ClassRoom } from "./class-room";

/*
  «Дивись і відповідай» for the whole class: the video plays on the teacher's screen, pauses at every
  stop and shows the question over the picture, like the children's own game; the children answer
  on their devices. After the video: the stops skipped past and the "after" questions.
  Texts with gaps stay in the children's own game: a whole text can't be typed together.
*/

const CHECK_TIME_MS = 250;

type AskTask = VideoStopTask | VideoAfterTask;
type Phase = "watch" | "ask" | "reveal" | "done";
/** Per task id: what each child answered. */
type Answers = Record<string, Record<string, string>>;

const subscribeFullscreen = (onChange: () => void) => {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
};
const isFullscreen = () => document.fullscreenElement !== null;
const canGoFullscreen = () => document.fullscreenEnabled;
const never = () => false;

const choiceTasksOf = (video: LessonVideo) => {
  const tasks = video.tasks.filter(isCompleteTask);
  const stops = tasks
    .filter((task): task is VideoStopTask => task.kind === "stop")
    .toSorted((a, b) => a.at - b.at);
  const after = tasks.filter((task): task is VideoAfterTask => task.kind === "after");
  return { stops, after, all: [...stops, ...after] satisfies AskTask[] };
};

export const hasLiveVideoTasks = (video: LessonVideo) =>
  youtubeIdOf(video.url) !== null && choiceTasksOf(video).all.length > 0;

const rightAnswerOf = (task: VideoChoiceTask) =>
  task.typed !== undefined ? (task.typed.split("/")[0] ?? "") : (task.options[task.answer] ?? "");

const isRightAnswer = (task: VideoChoiceTask, choice: string) =>
  task.typed !== undefined ? matchesAnswer(choice, task.typed) : choice === task.options[task.answer];

export const LiveVideo = ({
  video,
  classPlayers,
  room,
  onFinish,
}: {
  video: LessonVideo;
  classPlayers: BoardPlayer[];
  room: ClassRoom;
  onFinish: (result: Omit<GameResult, "gameId">) => void;
}) => {
  const videoId = youtubeIdOf(video.url);
  const { stops, after, all } = choiceTasksOf(video);
  const [phase, setPhase] = useState<Phase>("watch");
  const [task, setTask] = useState<AskTask | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [broken, setBroken] = useState(false);
  const [gameId] = useState(() => crypto.randomUUID().slice(0, 8));
  // The refs are for the player's callbacks, the state for the screen.
  const askedRef = useRef(new Set<string>());
  const phaseRef = useRef<Phase>("watch");
  const videoOver = useRef(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const fullscreen = useSyncExternalStore(subscribeFullscreen, isFullscreen, never);
  const fullscreenAllowed = useSyncExternalStore(subscribeFullscreen, canGoFullscreen, never);
  const { show, onAnswer } = room;

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const round = task ? all.findIndex((item) => item.id === task.id) + 1 : 0;
  const liveQuestion: LiveQuestion | null = task && {
    game: gameId,
    round,
    total: all.length,
    kind: "video",
    prompt: task.question,
    typed: task.typed !== undefined ? true : undefined,
    options: task.typed !== undefined ? [] : task.options,
  };
  const message: LiveMessage =
    liveQuestion && task && (phase === "ask" || phase === "reveal")
      ? phase === "ask"
        ? { type: "question", question: liveQuestion }
        : {
            type: "reveal",
            question: liveQuestion,
            correct: rightAnswerOf(task),
            accepted: task.typed,
          }
      : { type: "waiting" };
  const messageKey = JSON.stringify(message);

  useEffect(() => {
    show(JSON.parse(messageKey) as LiveMessage);
  }, [show, messageKey]);

  useEffect(() => () => show({ type: "waiting" }), [show]);

  // Answers count only for the question on screen; a child may change theirs until the answer is shown.
  const askingKey =
    phase === "ask" && task && liveQuestion ? JSON.stringify({ id: task.id, q: liveQuestion }) : "";
  useEffect(() => {
    if (!askingKey) return;
    const { id, q } = JSON.parse(askingKey) as { id: string; q: LiveQuestion };
    return onAnswer((incoming) => {
      if (incoming.game !== q.game || incoming.round !== q.round) return;
      const choice = incoming.choice.trim();
      if (!choice || (!q.typed && !q.options.some((option) => option.trim() === choice))) return;
      setAnswers((all) => {
        const mine = all[id] ?? {};
        return { ...all, [id]: { ...mine, [incoming.studentId]: choice } };
      });
    });
  }, [onAnswer, askingKey]);

  /** The next question once the video is over: a stop skipped past, then the "after" ones. */
  const nextAfterVideo = () =>
    [...stops, ...after].find((item) => !askedRef.current.has(item.id)) ?? null;

  const ask = (next: AskTask) => {
    askedRef.current.add(next.id);
    setTask(next);
    setPhase("ask");
  };

  const goAfterVideo = () => {
    videoOver.current = true;
    setVideoEnded(true);
    playerRef.current?.pauseVideo();
    const next = nextAfterVideo();
    if (next) ask(next);
    else setPhase("done");
  };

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
          playerVars: { rel: 0, playsinline: 1, modestbranding: 1, fs: 0, autoplay: 1, ...clipVars(video) },
          events: {
            onReady: () => {
              const frame = playerRef.current?.getIframe();
              if (frame) frame.title = "Відео";
              playerRef.current?.playVideo();
            },
            onStateChange: (event) => {
              if (event.data === ENDED && phaseRef.current === "watch" && !videoOver.current) goAfterVideo();
            },
            onError: () => setBroken(true),
          },
        });
        timer = window.setInterval(() => {
          const player = playerRef.current;
          if (!player?.getCurrentTime || phaseRef.current !== "watch" || videoOver.current) return;
          const now = player.getCurrentTime();
          const due = stops.find((item) => item.at <= now && !askedRef.current.has(item.id));
          if (due) {
            player.pauseVideo();
            ask(due);
          } else if (pastClipEnd(video, now)) {
            goAfterVideo();
          }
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

  // The summary is under the video: leave full screen.
  useEffect(() => {
    if (phase === "done" && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, [phase]);

  const goNext = () => {
    if (!task) return;
    if (task.kind === "stop" && !videoOver.current) {
      setTask(null);
      setPhase("watch");
      playerRef.current?.playVideo();
      return;
    }
    const next = nextAfterVideo();
    if (next) ask(next);
    else setPhase("done");
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void stageRef.current?.requestFullscreen().catch(() => {});
  };

  const score = all.reduce(
    (sum, item) =>
      sum + Object.values(answers[item.id] ?? {}).filter((choice) => isRightAnswer(item, choice)).length,
    0,
  );
  const answerCount = all.reduce((sum, item) => sum + Object.keys(answers[item.id] ?? {}).length, 0);

  const roundAnswers = task ? (answers[task.id] ?? {}) : {};
  const answeredCount = classPlayers.filter((player) => roundAnswers[player.id]).length;
  const revealed = phase === "reveal";
  const tileState = (option: string): TileState => {
    if (!revealed || !task) return "idle";
    return option === task.options[task.answer] ? "reveal" : "faded";
  };
  const asking = task && (phase === "ask" || phase === "reveal");

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div
        ref={stageRef}
        className={cn(
          "flex w-full max-w-5xl flex-col overflow-hidden rounded-[26px] border-4 border-b-[10px] border-ink/80 bg-ink [&:fullscreen]:max-w-none [&:fullscreen]:rounded-none [&:fullscreen]:border-0",
          phase === "done" && "hidden",
        )}
      >
        {/* Over the video when it is big enough (a laptop, full screen); under it in a narrow window. */}
        <div className="@container relative flex min-h-0 flex-col [:fullscreen_&]:flex-1">
          {videoId && !broken ? (
            <div
              ref={hostRef}
              className="aspect-video w-full [&>iframe]:size-full [:fullscreen_&]:aspect-auto [:fullscreen_&]:flex-1"
            />
          ) : (
            <p className="p-6 text-center font-display text-xl font-bold text-white">Відео не відкрилось 😕</p>
          )}

          {asking && task && (
            <div
              className={cn(
                "flex flex-col @3xl:absolute @3xl:inset-0 @3xl:overflow-y-auto [:fullscreen_&]:absolute [:fullscreen_&]:inset-0",
                videoEnded ? "@3xl:bg-ink/90" : "@3xl:bg-ink/35",
              )}
            >
              <div className="flex items-center gap-3 bg-ink/85 px-6 py-3">
                <KubikPixel
                  mood={revealed ? "happy" : "idle"}
                  className="size-14 shrink-0 [:fullscreen_&]:size-20"
                />
                <p lang="en" className="flex-1 font-display text-3xl font-bold text-white [:fullscreen_&]:text-5xl">
                  {task.question}
                </p>
                <span className="shrink-0 font-bold text-white/80 tabular-nums">
                  {round} / {all.length}
                </span>
              </div>
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4">
                {task.typed === undefined ? (
                  <div className="grid w-full max-w-2xl grid-cols-2 gap-3 [:fullscreen_&]:max-w-4xl">
                    {task.options.map((option, optionIndex) => (
                      <AnswerTile
                        key={`${optionIndex}-${option}`}
                        index={optionIndex}
                        label={option}
                        disabled
                        onClick={() => {}}
                        state={tileState(option)}
                      />
                    ))}
                  </div>
                ) : revealed ? (
                  <p
                    lang="en"
                    className="rounded-[20px] border-[3px] border-b-8 border-lime-700/60 bg-lime-100 px-8 py-3 font-display text-4xl font-bold text-ink [:fullscreen_&]:text-6xl"
                  >
                    {rightAnswerOf(task)}
                  </p>
                ) : (
                  <p className="rounded-full bg-surface-card px-6 py-2 font-display text-2xl font-bold text-ink">
                    ✏️ Пишіть відповідь на своїх пристроях
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 bg-ink/85 px-4 py-3">
                <ul aria-label="Хто відповів" className="flex flex-1 flex-wrap gap-2">
                  {classPlayers.map((player) => {
                    const choice = roundAnswers[player.id];
                    const right = choice ? isRightAnswer(task, choice) : false;
                    return (
                      <li
                        key={player.id}
                        className={cn(
                          "flex items-center gap-2 rounded-full border-2 py-1 pr-3 pl-1 font-bold",
                          !choice
                            ? "border-white/25 bg-white/10 text-white"
                            : !revealed || right
                              ? "border-lime-300 bg-lime-100 text-ink"
                              : "border-peach-300 bg-peach-100 text-ink",
                        )}
                      >
                        <GroupAvatar avatar={player.avatar} size="sm" />
                        <span>{player.name}</span>
                        {choice && !revealed && <Check aria-hidden="true" className="size-4" strokeWidth={3} />}
                        {choice && revealed && (
                          <span lang="en" className="max-w-40 truncate">
                            <span lang="uk" className="sr-only">
                              {right ? "правильно: " : "помилка: "}
                            </span>
                            {choice}
                          </span>
                        )}
                        <span className="sr-only">{choice ? (revealed ? "" : "є відповідь") : "думає"}</span>
                      </li>
                    );
                  })}
                </ul>
                <p role="status" className="font-display text-xl font-bold text-white">
                  {revealed ? "" : `Відповіли ${answeredCount} з ${classPlayers.length}`}
                </p>
                {revealed ? (
                  <button type="button" onClick={goNext} className={cn(GAME_BUTTON_PRIMARY, "px-6 py-2.5 text-xl")}>
                    {task.kind === "stop" && !videoEnded ? "Дивимось далі" : "Далі"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhase("reveal")}
                    className={cn(GAME_BUTTON_LIME, "px-6 py-2.5 text-xl")}
                  >
                    Показати відповідь
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          {phase === "watch" && <p className="font-display text-xl font-bold text-white">Дивимось уважно! 👀</p>}
          <div className="ml-auto flex flex-wrap items-center gap-3">
            {fullscreenAllowed && videoId && !broken && (
              <button type="button" onClick={toggleFullscreen} className={cn(GAME_BUTTON_WHITE, "px-4 py-2 text-lg")}>
                {fullscreen ? (
                  <Minimize aria-hidden="true" className="size-5" strokeWidth={2.75} />
                ) : (
                  <Maximize aria-hidden="true" className="size-5" strokeWidth={2.75} />
                )}
                {fullscreen ? "Згорнути" : "На весь екран"}
              </button>
            )}
            {phase === "watch" && (
              <button type="button" onClick={goAfterVideo} className={cn(GAME_BUTTON_WHITE, "px-4 py-2 text-lg")}>
                До питань після відео
              </button>
            )}
          </div>
        </div>
      </div>

      {phase === "done" && (
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
          <h2 className="font-display text-4xl font-bold text-ink">Команда: {score} ⭐</h2>
          <ul className="flex w-full flex-col gap-3 text-left">
            {classPlayers.map((player) => {
              const mine = all.filter((item) => answers[item.id]?.[player.id]);
              const right = mine.filter((item) => isRightAnswer(item, answers[item.id]?.[player.id] ?? ""));
              return (
                <li
                  key={player.id}
                  className="flex items-center gap-4 rounded-[18px] border-[3px] border-b-[6px] border-ink/15 bg-surface-card p-3"
                >
                  <GroupAvatar avatar={player.avatar} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-xl font-bold text-ink">{player.name}</span>
                    <span className="block text-ink-muted">
                      {mine.length === 0 ? "Не відповідали" : `Правильно ${right.length} з ${mine.length}`}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            autoFocus
            onClick={() => onFinish({ correct: score, total: answerCount, mistakes: [] })}
            className={cn(GAME_BUTTON_PRIMARY, "px-8 py-4 text-xl")}
          >
            Далі
          </button>
        </div>
      )}
    </div>
  );
};
