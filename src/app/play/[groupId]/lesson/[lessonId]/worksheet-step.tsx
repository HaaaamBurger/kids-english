"use client";

import { useState } from "react";
import { WorksheetSheet } from "@/components/worksheet-sheet";
import { cn } from "@/lib/cn";
import {
  allFields,
  scoreWorksheet,
  type LessonWorksheet,
  type WorksheetResult,
} from "@/lib/worksheets";
import { GAME_BUTTON_PRIMARY } from "../../../_ui";

type Props = {
  sheet: LessonWorksheet;
  onFinish: (result: WorksheetResult) => void;
};

/** The child fills the worksheet, checks it once, sees what was right, and goes on. */
export const WorksheetStep = ({ sheet, onFinish }: Props) => {
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<WorksheetResult | null>(null);
  const writable = allFields(sheet).filter((field) => field.kind !== "listen");
  const empty = writable.filter((field) => !values[field.id]?.trim()).length;

  return (
    <div className="flex flex-col items-center gap-5">
      <h2 className="font-display text-3xl font-bold text-ink">
        {sheet.title}
      </h2>
      <div className="w-full max-w-6xl">
        <WorksheetSheet
          title={sheet.title}
          pages={sheet.pages}
          values={values}
          checked={Boolean(result)}
          onChange={(fieldId, value) =>
            setValues((prev) => ({ ...prev, [fieldId]: value }))
          }
        />
      </div>
      {result ? (
        <div className="flex flex-wrap items-center justify-center gap-4">
          {result.total > 0 && (
            <p
              role="status"
              className="font-display text-2xl font-bold text-ink"
            >
              ⭐ {result.correct} з {result.total}
            </p>
          )}
          <button
            type="button"
            autoFocus
            onClick={() => onFinish(result)}
            className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-2xl")}
          >
            Далі
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-4">
          {empty > 0 && (
            <p className="font-display text-xl font-bold text-ink-muted">
              Порожніх полів: {empty}
            </p>
          )}
          <button
            type="button"
            onClick={() => setResult(scoreWorksheet(sheet, values))}
            className={cn(GAME_BUTTON_PRIMARY, "px-8 py-3 text-2xl")}
          >
            Готово
          </button>
        </div>
      )}
    </div>
  );
};
