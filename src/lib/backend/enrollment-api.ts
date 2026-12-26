"use client";

import { backendRequest } from "./backend-client";
import { BACKEND_PATHS } from "./backend-config";
import type {
  ClaimResponse,
  InviteResponse,
  JoinResponse,
  LinkTokenResponse,
} from "./backend-types";

export type JoinInput = { code: string; name: string; avatarId: string };

export const fetchInvite = (code: string) =>
  backendRequest<InviteResponse>(BACKEND_PATHS.invite(code));

/** Adds the child to the group and signs this device in as them (the backend sets the cookies). */
export const joinGroup = (input: JoinInput) =>
  backendRequest<JoinResponse>(BACKEND_PATHS.join, "POST", input);

/** Signs this device in as the child whose personal link was opened. */
export const claimPersonalLink = (token: string) =>
  backendRequest<ClaimResponse>(BACKEND_PATHS.claim, "POST", { token });

export const renewPersonalLink = (studentId: string) =>
  backendRequest<LinkTokenResponse>(BACKEND_PATHS.studentLink(studentId), "POST");
