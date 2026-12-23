"use client";

import { deleteFile, downloadFile, uploadFile } from "./backend/files-api";

/*
  Pictures, homework photos, video and sound files all live in the backend's file storage,
  so every device of the class sees them. Photos are shrunk in the browser before upload.
*/

/** Longest side after shrinking: a notebook page stays readable, the file stays small. */
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.75;

/** Phone photos are 4–10 MB; this makes them about 200–400 KB JPEGs (word cards ask for smaller). */
export const shrinkPhoto = async (
  file: Blob,
  maxSide: number = MAX_SIDE,
): Promise<Blob> => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("photo"))),
      "image/jpeg",
      JPEG_QUALITY,
    ),
  );
};

export const savePhoto = (blob: Blob) => uploadFile(blob);

export const deletePhoto = (id: string) => deleteFile(id);

export const loadPhoto = (id: string) => downloadFile(id);
