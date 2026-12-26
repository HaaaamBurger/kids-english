"use client";

import type { OwnBook, UnitContent } from "../teacher-store";
import { BACKEND_PATHS } from "./backend-config";
import { settingsOf, type TeacherSettings } from "./teacher-settings";
import { omit, put, remove, writer } from "./writer";

const SETTINGS_KEY = "settings";

export const settingsWriter = writer<TeacherSettings>({
  items: (state) => [settingsOf(state)],
  key: () => SETTINGS_KEY,
  save: (item) => put(BACKEND_PATHS.contentSettings, { data: item }),
  remove: async () => undefined,
});

export const bookWriter = writer<OwnBook>({
  items: (state) => state.books,
  key: (item) => item.id,
  save: (item) => put(BACKEND_PATHS.book(item.id), { data: omit(item, "id") }),
  remove: (item) => remove(BACKEND_PATHS.book(item.id)),
});

export const unitWriter = writer<UnitContent>({
  items: (state) => Object.values(state.units),
  key: (item) => item.unitId,
  save: (item) =>
    put(BACKEND_PATHS.unit(item.unitId), {
      updatedAt: item.updatedAt,
      data: omit(item, "unitId"),
    }),
  remove: (item) => remove(BACKEND_PATHS.unit(item.unitId)),
});
