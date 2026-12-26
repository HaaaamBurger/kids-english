"use client";

import { BackendError, backendBlobRequest, backendRequest } from "./backend-client";
import { BACKEND_PATHS, HTTP_STATUS } from "./backend-config";
import type { StoredFileResponse } from "./backend-types";

const FILE_PART = "file";
/** A shrunk photo is a Blob without a name; the backend goes by its type, not its name. */
const UNNAMED_FILE = "upload";

/** Files never change under their id, so each is downloaded once per page. */
const downloads = new Map<string, Promise<Blob | undefined>>();

export const uploadFile = async (blob: Blob) => {
  const form = new FormData();
  form.append(FILE_PART, blob, blob instanceof File ? blob.name : UNNAMED_FILE);
  const saved = await backendRequest<StoredFileResponse>(BACKEND_PATHS.files, "POST", form);
  return saved.id;
};

const isMissing = (error: unknown) =>
  error instanceof BackendError && error.status === HTTP_STATUS.notFound;

const fetchFile = async (id: string) => {
  try {
    return await backendBlobRequest(BACKEND_PATHS.file(id));
  } catch (error) {
    downloads.delete(id);
    if (isMissing(error)) return undefined;
    throw error;
  }
};

/** The file, or undefined when the backend doesn't have it (e.g. kept only in another browser). */
export const downloadFile = (id: string) => {
  const cached = downloads.get(id) ?? fetchFile(id);
  downloads.set(id, cached);
  return cached;
};

export const deleteFile = async (id: string) => {
  downloads.delete(id);
  await backendRequest<void>(BACKEND_PATHS.file(id), "DELETE");
};
