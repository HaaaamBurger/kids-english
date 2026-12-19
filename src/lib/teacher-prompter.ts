"use client";

import { useEffect, useState } from "react";

/*
  «Слово для мене»: a small window only the teacher sees. When she shares the presentation tab with the class, this
  window stays off the shared screen, so she can read the word the chosen child shows or explains while the class
  can't. The class screen and the window talk over a BroadcastChannel: same browser, nothing goes to a server.
*/

const CHANNEL_NAME = "yapigo-teacher-prompter";
export const PROMPTER_PATH = "/present/prompter";
const PROMPTER_WINDOW_NAME = "yapigo-prompter";
const PROMPTER_WINDOW_FEATURES = "popup,width=460,height=420";

export type PrompterCard = {
  /** «Крокодил», «Еліас»: what the round is. */
  gameTitle: string;
  word: string;
  translation: string;
  actorName: string;
  round: number;
  total: number;
};

type PrompterMessage = { type: "card"; card: PrompterCard | null } | { type: "ask" };

const openChannel = () => (typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL_NAME));

export const openPrompterWindow = () => {
  window.open(PROMPTER_PATH, PROMPTER_WINDOW_NAME, PROMPTER_WINDOW_FEATURES);
};

/** The class screen: keeps the teacher's window showing the current word, and empties it when the game ends. */
export const usePrompterCard = (card: PrompterCard | null) => {
  const cardKey = JSON.stringify(card);

  useEffect(() => {
    const channel = openChannel();
    if (!channel) return;
    const current = JSON.parse(cardKey) as PrompterCard | null;
    const post = () => channel.postMessage({ type: "card", card: current } satisfies PrompterMessage);
    post();
    channel.onmessage = (event: MessageEvent<PrompterMessage>) => {
      if (event.data.type === "ask") post();
    };
    return () => channel.close();
  }, [cardKey]);

  useEffect(
    () => () => {
      const channel = openChannel();
      channel?.postMessage({ type: "card", card: null } satisfies PrompterMessage);
      channel?.close();
    },
    [],
  );
};

/** The teacher's window: the card the class screen sends; on opening it asks for the current one. */
export const useReceivedPrompterCard = () => {
  const [card, setCard] = useState<PrompterCard | null>(null);

  useEffect(() => {
    const channel = openChannel();
    if (!channel) return;
    channel.onmessage = (event: MessageEvent<PrompterMessage>) => {
      if (event.data.type === "card") setCard(event.data.card);
    };
    channel.postMessage({ type: "ask" } satisfies PrompterMessage);
    return () => channel.close();
  }, []);

  return card;
};
