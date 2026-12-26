"use client";

import type { LiveStatus } from "../live-room";
import { fetchAccount } from "./auth-api";
import { BACKEND_PATHS, BACKEND_PREFIX } from "./backend-config";

/*
  The backend relays a group's live room over one WebSocket. Several parts of one tab may join the
  same room (the child's «Відповідати на уроці» button and the answer page it opens, or React
  mounting twice), so they share one socket: the backend never echoes a message to its sender,
  and the parts of one tab don't hear each other either.
*/

const RECONNECT_DELAYS_MS = [1_000, 2_000, 5_000, 10_000] as const;
/** A last message (e.g. "closed") may still be on its way when the last member leaves. */
const CLOSE_DELAY_MS = 500;
const SECURE_PROTOCOL = "https:";

type Member = {
  onData: (data: unknown) => void;
  onStatus: (status: LiveStatus) => void;
};

type Room = {
  members: Set<Member>;
  status: LiveStatus;
  send: (data: unknown) => void;
  close: () => void;
  closeTimer?: number;
};

export type SocketRoom = { send: (data: unknown) => void; leave: () => void };

const rooms = new Map<string, Room>();

const socketUrl = (groupId: string) => {
  const scheme = window.location.protocol === SECURE_PROTOCOL ? "wss" : "ws";
  return `${scheme}://${window.location.host}${BACKEND_PREFIX}${BACKEND_PATHS.liveRoom(groupId)}`;
};

const parseData = (raw: unknown) => {
  if (typeof raw !== "string") return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
};

const reconnectDelay = (attempt: number) =>
  RECONNECT_DELAYS_MS[Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)];

const openRoom = (groupId: string): Room => {
  const queue: string[] = [];
  let socket: WebSocket | null = null;
  let isClosed = false;
  let attempt = 0;
  let reconnectTimer: number | undefined;

  const room: Room = {
    members: new Set(),
    status: "connecting",
    send: (data) => {
      const raw = JSON.stringify(data);
      if (socket?.readyState === WebSocket.OPEN) socket.send(raw);
      else queue.push(raw);
    },
    close: () => {
      isClosed = true;
      window.clearTimeout(reconnectTimer);
      socket?.close();
    },
  };
  const setStatus = (status: LiveStatus) => {
    room.status = status;
    room.members.forEach((member) => member.onStatus(status));
  };

  const connect = () => {
    if (isClosed) return;
    setStatus("connecting");
    socket = new WebSocket(socketUrl(groupId));
    socket.onopen = () => {
      attempt = 0;
      setStatus("ready");
      queue.splice(0).forEach((raw) => socket?.send(raw));
    };
    socket.onmessage = (event: MessageEvent<unknown>) => {
      const data = parseData(event.data);
      if (data !== undefined) room.members.forEach((member) => member.onData(data));
    };
    socket.onclose = () => {
      if (isClosed) return;
      setStatus("error");
      reconnectTimer = window.setTimeout(() => void reconnect(), reconnectDelay(attempt));
      attempt += 1;
    };
  };

  // The socket outlives the 15-minute access cookie: asking "who am I" refreshes it before trying again.
  const reconnect = async () => {
    await fetchAccount().catch(() => undefined);
    connect();
  };

  connect();
  return room;
};

/** Joins the group's room; data sent before the socket is open waits in a queue. */
export const joinSocketRoom = (
  groupId: string,
  onData: (data: unknown) => void,
  onStatus: (status: LiveStatus) => void,
): SocketRoom => {
  const room = rooms.get(groupId) ?? openRoom(groupId);
  rooms.set(groupId, room);
  window.clearTimeout(room.closeTimer);

  const member: Member = { onData, onStatus };
  room.members.add(member);
  onStatus(room.status);

  return {
    send: room.send,
    leave: () => {
      if (!room.members.delete(member) || room.members.size > 0) return;
      room.closeTimer = window.setTimeout(() => {
        if (room.members.size > 0) return;
        rooms.delete(groupId);
        room.close();
      }, CLOSE_DELAY_MS);
    },
  };
};
