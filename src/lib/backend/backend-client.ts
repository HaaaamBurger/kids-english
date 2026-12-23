"use client";

import {
  BACKEND_PATHS,
  BACKEND_PREFIX,
  HTTP_STATUS,
} from "./backend-config";

type Method = "GET" | "POST" | "PUT" | "DELETE";

/** The backend's error body: a stable code to switch on and an English message for logs. */
export class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const UNKNOWN_ERROR_CODE = "UNKNOWN";

/** Signing in or out never retries with a refreshed session. */
const WITHOUT_REFRESH: readonly string[] = [
  BACKEND_PATHS.signIn,
  BACKEND_PATHS.signUp,
  BACKEND_PATHS.refresh,
  BACKEND_PATHS.logOut,
  BACKEND_PATHS.verifyEmail,
  BACKEND_PATHS.resendVerification,
  BACKEND_PATHS.passwordReset,
  BACKEND_PATHS.passwordResetConfirm,
  BACKEND_PATHS.providers,
];

/** A file goes as multipart (the browser sets its boundary); anything else as JSON. */
const toRequestBody = (body: unknown): Pick<RequestInit, "headers" | "body"> => {
  if (body === undefined) return {};
  if (body instanceof FormData) return { body };
  return { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
};

const send = (path: string, method: Method, body?: unknown) =>
  fetch(`${BACKEND_PREFIX}${path}`, {
    method,
    credentials: "same-origin",
    ...toRequestBody(body),
  });

const toBackendError = async (response: Response) => {
  const body: unknown = await response.json().catch(() => null);
  const fields = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const code = typeof fields.code === "string" ? fields.code : UNKNOWN_ERROR_CODE;
  const message = typeof fields.message === "string" ? fields.message : response.statusText;
  return new BackendError(response.status, code, message);
};

let refreshing: Promise<boolean> | null = null;

/** One refresh at a time: several requests may find the access cookie expired together. */
const refreshSession = () => {
  refreshing ??= send(BACKEND_PATHS.refresh, "POST")
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

const sendWithRefresh = async (path: string, method: Method, body?: unknown) => {
  const response = await send(path, method, body);
  if (response.status !== HTTP_STATUS.unauthorized) return response;
  if (WITHOUT_REFRESH.includes(path) || !(await refreshSession())) return response;
  return send(path, method, body);
};

const sendOrThrow = async (path: string, method: Method, body?: unknown) => {
  const response = await sendWithRefresh(path, method, body);
  if (!response.ok) throw await toBackendError(response);
  return response;
};

/** Calls the backend; an expired session is refreshed once, any other failure throws BackendError. */
export const backendRequest = async <T>(
  path: string,
  method: Method = "GET",
  body?: unknown,
): Promise<T> => {
  const response = await sendOrThrow(path, method, body);
  if (response.status === HTTP_STATUS.noContent) return undefined as T;
  return (await response.json()) as T;
};

/** Downloads a file from the backend, with the same session refresh as backendRequest. */
export const backendBlobRequest = async (path: string) =>
  (await sendOrThrow(path, "GET")).blob();

export const isBackendErrorWithCode = (error: unknown, code: string) =>
  error instanceof BackendError && error.code === code;
