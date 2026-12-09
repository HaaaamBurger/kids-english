"use client";

import { savePhoto, shrinkPhoto } from "@/lib/photo-store";
import { newId } from "@/lib/teacher-store";
import type { WorksheetPage } from "@/lib/worksheets";

/** A page stays readable on a big screen, and the lesson copy stays small. */
const PAGE_MAX_SIDE = 1600;

/** Pictures of the worksheet pages → shrunk JPEGs in the photo storage. */
export const uploadPages = async (files: File[]): Promise<WorksheetPage[]> =>
  Promise.all(
    files
      .filter((file) => file.type.startsWith("image/"))
      .map(async (file) => {
        const blob = await shrinkPhoto(file, PAGE_MAX_SIDE);
        const bitmap = await createImageBitmap(blob);
        const page: WorksheetPage = {
          id: newId(),
          photoId: await savePhoto(blob),
          width: bitmap.width,
          height: bitmap.height,
          fields: [],
        };
        bitmap.close();
        return page;
      }),
  );

/** "Food_worksheet-2.png" → "Food worksheet 2". */
export const titleFromFile = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
