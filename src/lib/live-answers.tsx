"use client";

import { createContext, useContext, type ComponentType } from "react";
import type { GameId } from "./catalog/games";
import type { GameResult } from "./teacher-store";

/*
  "Діти відповідають з пристроїв" on the class screen. While it is on, the lesson's games run as
  usual, but a game that can be answered from devices (quiz, listen and choose, the video) shows the
  question to the class and takes the answers from the children's phones. The class screen provides
  the view; the game runner only asks for it, so it doesn't need to know about the live room.
*/

export type LiveGameRequest = {
  gameId: GameId;
  /** The word topic the runner plays this game with (undefined: all the lesson's words). */
  topicId?: string;
  onFinish: (result: Omit<GameResult, "gameId">) => void;
};

export type LiveGames = {
  /** Can this game take the answers from devices? The others are played on the screen as usual. */
  supports: (gameId: GameId) => boolean;
  /** The device version of a game (a stable component, so a game keeps its state). */
  Game: ComponentType<LiveGameRequest>;
};

export const LiveAnswersContext = createContext<LiveGames | null>(null);

export const useLiveGames = () => useContext(LiveAnswersContext);
