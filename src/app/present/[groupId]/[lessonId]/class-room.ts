"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { joinLiveRoom, type LiveMessage, type LiveRoom, type LiveStatus } from "@/lib/live-room";

type AnswerMessage = Extract<LiveMessage, { type: "answer" }>;

export type ClassRoom = {
  /** Children whose device said hello or answered. */
  online: string[];
  status: LiveStatus;
  /** What the class screen shows now; devices that join later get it too. */
  show: (message: LiveMessage) => void;
  /** Answers of the group's children; returns the unsubscribe. */
  onAnswer: (handler: (answer: AnswerMessage) => void) => () => void;
};

/**
 * One live room for as long as "answers from devices" is on, shared by every game in turn,
 * so the children's devices stay connected while the teacher moves from game to game.
 */
export const useClassRoom = (
  groupId: string,
  playerIds: string[],
  /** Off: no room is open (the switch "answers from devices" is off). */
  enabled = true,
): ClassRoom => {
  const [online, setOnline] = useState<string[]>([]);
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const room = useRef<LiveRoom | null>(null);
  const current = useRef<LiveMessage>({ type: "waiting" });
  const handlers = useRef(new Set<(answer: AnswerMessage) => void>());
  const idsKey = playerIds.join(",");

  useEffect(() => {
    if (!enabled) return;
    const ids = new Set(idsKey.split(","));
    const markOnline = (id: string) =>
      setOnline((list) => (list.includes(id) ? list : [...list, id]));
    const joined = joinLiveRoom(
      groupId,
      (incoming) => {
        if (incoming.type === "hello" && ids.has(incoming.studentId)) {
          markOnline(incoming.studentId);
          joined.send(current.current);
        }
        if (incoming.type === "answer" && ids.has(incoming.studentId)) {
          markOnline(incoming.studentId);
          handlers.current.forEach((handler) => handler(incoming));
        }
      },
      setStatus,
    );
    room.current = joined;
    joined.send(current.current);
    // Closing the tab skips React's clean-up: still tell the devices the lesson is over.
    const closeRoom = () => joined.send({ type: "closed" });
    window.addEventListener("pagehide", closeRoom);
    return () => {
      window.removeEventListener("pagehide", closeRoom);
      joined.send({ type: "closed" });
      joined.leave();
      room.current = null;
      setOnline([]);
      setStatus("connecting");
    };
  }, [groupId, idsKey, enabled]);

  // Stable, so games can use them in their effects.
  const show = useCallback((message: LiveMessage) => {
    if (JSON.stringify(message) === JSON.stringify(current.current)) return;
    current.current = message;
    room.current?.send(message);
  }, []);
  const onAnswer = useCallback((handler: (answer: AnswerMessage) => void) => {
    handlers.current.add(handler);
    return () => {
      handlers.current.delete(handler);
    };
  }, []);

  return { online, status, show, onAnswer };
};
