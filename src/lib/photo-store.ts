"use client";

/*
  Photos of written homework live in this browser's IndexedDB: too big for localStorage.
  Until there is a server they don't leave the device they were taken on.
*/

const DB_NAME = "kids-english-photos";
const STORE = "photos";
/** Longest side after shrinking: a notebook page stays readable, the file stays small. */
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.75;

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const run = async <T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
) => {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const request = action(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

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

export const savePhoto = async (blob: Blob) => {
  const id = crypto.randomUUID();
  await run("readwrite", (store) => store.put(blob, id));
  return id;
};

export const deletePhoto = (id: string) =>
  run("readwrite", (store) => store.delete(id));

export const loadPhoto = (id: string) =>
  run<Blob | undefined>("readonly", (store) => store.get(id));
