"use client";

import { joinSocketRoom } from "./backend/live-socket";

/*
  The "room" of a live lesson: the teacher's screen asks, the children's devices answer.
  It is a WebSocket the backend relays to the group's teacher and children only.
  Nothing is stored: messages only pass through.
*/

/**
 * "form": «Обери форму», a sentence with a gap and the forms to choose from.
 * "write": «Напиши слово», the child types the English word.
 * "order": «Збери речення», the child taps the words (the options) into the right order.
 * "sentence": «Напиши речення», the child sees the words scattered (the prompt) and types the sentence.
 * "lava": «Підлога — лава», the English word (the prompt) and its Ukrainian translations to choose from.
 * "match": «Перетягни до перекладу», the same English word → its translation, without the lava's timer.
 */
export type LiveQuestionKind = "quiz" | "listen" | "form" | "write" | "order" | "sentence" | "lava" | "match";

const KNOWN_KINDS: readonly string[] = ["quiz", "listen", "form", "write", "order", "sentence", "lava", "match", "video"];

/** A device opened before an update may get a kind of question it doesn't know yet. */
export const isKnownKind = (kind: string) => KNOWN_KINDS.includes(kind);

export type LiveQuestion = {
  /** A new id for every game, so question 1 of the next game is a new question. */
  game: string;
  round: number;
  total: number;
  /** "video": a question at a stop of the lesson's video, asked from the teacher's laptop. */
  kind: LiveQuestionKind | "video";
  /** Quiz: the Ukrainian word. Form: the sentence with ___. Video: the question. */
  prompt: string;
  /** Video: the child types the answer instead of choosing (options are then empty). */
  typed?: boolean;
  /** Listen and choose: the word the device can say again. */
  say?: string;
  options: string[];
};

/** How the chosen child gives the word away: shows it without words, or explains it in English («Еліас»). */
export type LiveActingMode = "crocodile" | "alias";

/** «Крокодил» or «Еліас» from devices: one child (the actor) gets the word, the others guess. */
export type LiveCrocodile = {
  game: string;
  /** None: «Крокодил» (older screens send none). */
  mode?: LiveActingMode;
  round: number;
  total: number;
  actorId: string;
  /** Only the actor's device shows it until `revealed`, then everyone sees it. */
  word: string;
  translation: string;
  revealed: boolean;
};

export type LiveMessage =
  /** Teacher: the room is open, no question yet (or the game is over). */
  | { type: "waiting" }
  | { type: "question"; question: LiveQuestion }
  /** `accepted`: for a typed question, every accepted answer ("is making/'s making"). */
  | { type: "reveal"; question: LiveQuestion; correct: string; accepted?: string }
  | { type: "closed" }
  | { type: "crocodile"; crocodile: LiveCrocodile }
  /** Child: "I'm here", the teacher answers with what is on screen now. */
  | { type: "hello"; studentId: string }
  | { type: "answer"; game: string; round: number; studentId: string; choice: string };

export type LiveStatus = "connecting" | "ready" | "error";

export type LiveRoom = {
  send: (message: LiveMessage) => void;
  leave: () => void;
};

const MAX_TEXT = 200;

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.length <= MAX_TEXT;

const isQuestion = (value: unknown): value is LiveQuestion => {
  if (typeof value !== "object" || value === null) return false;
  const question = value as Record<string, unknown>;
  return (
    isText(question.game) &&
    typeof question.round === "number" &&
    typeof question.total === "number" &&
    // An unknown kind still gets through: the device then asks to reload the page.
    isText(question.kind) &&
    isText(question.prompt) &&
    (question.typed === undefined || typeof question.typed === "boolean") &&
    (question.say === undefined || isText(question.say)) &&
    Array.isArray(question.options) &&
    question.options.length <= 16 &&
    question.options.every(isText)
  );
};

const isCrocodile = (value: unknown): value is LiveCrocodile => {
  if (typeof value !== "object" || value === null) return false;
  const crocodile = value as Record<string, unknown>;
  return (
    isText(crocodile.game) &&
    (crocodile.mode === undefined || crocodile.mode === "crocodile" || crocodile.mode === "alias") &&
    typeof crocodile.round === "number" &&
    typeof crocodile.total === "number" &&
    isText(crocodile.actorId) &&
    isText(crocodile.word) &&
    isText(crocodile.translation) &&
    typeof crocodile.revealed === "boolean"
  );
};

/** Messages come from other devices: only well-formed ones get through. */
export const isLiveMessage = (value: unknown): value is LiveMessage => {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Record<string, unknown>;
  switch (message.type) {
    case "waiting":
    case "closed":
      return true;
    case "question":
      return isQuestion(message.question);
    case "crocodile":
      return isCrocodile(message.crocodile);
    case "reveal":
      return (
        isQuestion(message.question) &&
        isText(message.correct) &&
        (message.accepted === undefined || isText(message.accepted))
      );
    case "hello":
      return isText(message.studentId);
    case "answer":
      return (
        isText(message.game) &&
        typeof message.round === "number" &&
        isText(message.studentId) &&
        isText(message.choice)
      );
    default:
      return false;
  }
};

/** Joins the group's live room; messages sent before the connection is up wait in a queue. */
export const joinLiveRoom = (
  groupId: string,
  onMessage: (message: LiveMessage) => void,
  onStatus: (status: LiveStatus) => void = () => {},
): LiveRoom =>
  joinSocketRoom(
    groupId,
    (data) => {
      if (isLiveMessage(data)) onMessage(data);
    },
    onStatus,
  );
