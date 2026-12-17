"use client";

import { Smartphone } from "lucide-react";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { BoardPlayer } from "@/app/play/[groupId]/lesson/[lessonId]/board-game";
import { GroupAvatar } from "@/components/group-avatar";
import { cn } from "@/lib/cn";
import { getSupabase } from "@/lib/supabase";
import type { GameId } from "@/lib/catalog/games";
import { lessonGrammarTopics } from "@/lib/grammar-bank";
import { lessonWordsFor } from "@/lib/word-groups";
import { LiveAnswersContext, type LiveGameRequest } from "@/lib/live-answers";
import type { LiveQuestionKind } from "@/lib/live-room";
import type { Lesson } from "@/lib/teacher-store";
import { useClassRoom, type ClassRoom } from "./class-room";
import { LiveCrocodile } from "./live-crocodile";
import { LiveQuiz, STATUS_TEXT } from "./live-quiz";
import { hasLiveVideoTasks, LiveVideo } from "./live-video";

type Props = {
  lesson: Lesson;
  classPlayers: BoardPlayer[];
  children: ReactNode;
};

/**
 * The class screen's games with one switch: "Діти відповідають з пристроїв". Switched on, the same
 * games go on, but the quiz, «Перетягни до перекладу», "listen and choose", «Обери форму», «Напиши слово», «Збери речення» and the video take the answers from the children's
 * devices (and «Крокодил» and «Еліас» send the word to one child's device); the other games stay on the screen as usual.
 */
export const LiveAnswersSwitch = ({ lesson, classPlayers, children }: Props) => {
  const [on, setOn] = useState(false);
  const live = on && classPlayers.length > 0;
  const room = useClassRoom(
    lesson.groupId,
    classPlayers.map((player) => player.id),
    live,
  );
  const games = useMemo(() => ({ supports: supports(lesson), Game: LiveGame }), [lesson]);
  if (classPlayers.length === 0) return <>{children}</>;
  const toggle = (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setOn(!on)}
      className="inline-flex items-center gap-3 rounded-full border-[3px] border-b-[6px] border-ink/15 bg-surface-card py-2 pr-2 pl-4 font-display text-lg font-bold text-ink transition-transform focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5"
    >
      <Smartphone aria-hidden="true" className="size-5 text-brand-600" strokeWidth={2.5} />
      Діти відповідають з пристроїв
      <span
        aria-hidden="true"
        className={cn(
          "flex h-8 w-14 items-center rounded-full p-1 transition-colors",
          on ? "bg-lime-600" : "bg-ink/20",
        )}
      >
        <span
          className={cn(
            "size-6 rounded-full bg-white shadow transition-transform",
            on && "translate-x-6",
          )}
        />
      </span>
    </button>
  );

  // The same tree whether the switch is on or off, so switching it keeps the lesson where it is
  // (the game on screen just restarts in its device or screen version).
  return (
    <LiveAnswersContext value={live ? games : null}>
      <LiveDataContext value={live ? { lesson, classPlayers, room } : null}>
        <div className="flex flex-col gap-6">
          {children}
          <div className="flex flex-wrap items-center justify-end gap-3">
            {live && <OnlineStrip room={room} classPlayers={classPlayers} />}
            {toggle}
          </div>
        </div>
      </LiveDataContext>
    </LiveAnswersContext>
  );
};

type LiveData = { lesson: Lesson; classPlayers: BoardPlayer[]; room: ClassRoom };
const LiveDataContext = createContext<LiveData | null>(null);

const supports = (lesson: Lesson) => (gameId: GameId) =>
  gameId === "quiz" ||
  gameId === "lava-floor" ||
  gameId === "drag-match" ||
  gameId === "listen-and-choose" ||
  gameId === "crocodile" ||
  gameId === "alias" ||
  (gameId === "missing-word" &&
    lessonGrammarTopics(lesson).some((topic) => topic.choose.length > 0)) ||
  (gameId === "word-order" &&
    lessonGrammarTopics(lesson).some((topic) => topic.order.length > 0)) ||
  gameId === "write-word" ||
  (gameId === "write-sentence" && hasSentences(lesson)) ||
  (gameId === "video-quiz" && Boolean(lesson.video && hasLiveVideoTasks(lesson.video)));

/** Like the homework game: grammar sentences, or whole sentences among the lesson's words. */
const hasSentences = (lesson: Lesson) =>
  lessonGrammarTopics(lesson).some((topic) => topic.order.length > 0) ||
  lessonWordsFor(lesson).some((word) => word.term.trim().split(/\s+/).length >= 3);

const LIVE_QUIZ_KINDS: Partial<Record<GameId, LiveQuestionKind>> = {
  quiz: "quiz",
  "lava-floor": "lava",
  "drag-match": "match",
  "write-sentence": "sentence",
  "listen-and-choose": "listen",
  "missing-word": "form",
  "write-word": "write",
  "word-order": "order",
};

/** The device version of the runner's current game. */
const LiveGame = ({ gameId, topicId, onFinish }: LiveGameRequest) => {
  const data = useContext(LiveDataContext);
  if (!data) return null;
  const { lesson, classPlayers, room } = data;
  if (gameId === "crocodile" || gameId === "alias") {
    return (
      <LiveCrocodile
        mode={gameId}
        lesson={lesson}
        classPlayers={classPlayers}
        room={room}
        topicId={topicId}
        onFinish={onFinish}
      />
    );
  }
  if (gameId === "video-quiz" && lesson.video) {
    return <LiveVideo video={lesson.video} classPlayers={classPlayers} room={room} onFinish={onFinish} />;
  }
  return (
    <LiveQuiz
      lesson={lesson}
      classPlayers={classPlayers}
      room={room}
      kind={LIVE_QUIZ_KINDS[gameId] ?? "listen"}
      topicId={topicId}
      onFinish={onFinish}
    />
  );
};

/** Who is connected: the children open their link and press «Відповідати на уроці». */
const OnlineStrip = ({ room, classPlayers }: { room: ClassRoom; classPlayers: BoardPlayer[] }) => (
  <div className="flex flex-wrap items-center gap-2">
    <p role="status" className={cn("font-bold", room.status === "error" ? "text-peach-700" : "text-ink-muted")}>
      {room.status === "ready"
        ? `На зв’язку ${room.online.length} з ${classPlayers.length}`
        : STATUS_TEXT[room.status]}
      {room.status === "ready" && !getSupabase() && " · без бази даних працює лише в цьому браузері"}
    </p>
    <ul aria-label="Учні" className="flex flex-wrap gap-1.5">
      {classPlayers.map((player) => {
        const here = room.online.includes(player.id);
        return (
          <li
            key={player.id}
            title={player.name}
            className={cn(
              "rounded-full border-2 p-0.5",
              here ? "border-lime-600 bg-lime-100" : "border-ink/15 opacity-50",
            )}
          >
            <GroupAvatar avatar={player.avatar} size="sm" />
            <span className="sr-only">
              {player.name}: {here ? "на зв’язку" : "ще не підключилися"}
            </span>
          </li>
        );
      })}
    </ul>
  </div>
);
