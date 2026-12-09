"use client";

import { FileText, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { withCatalog } from "@/lib/catalog/worksheets";
import { loadPhoto } from "@/lib/photo-store";
import { plural } from "@/lib/plural";
import { useTeacherState } from "@/lib/teacher-store";
import {
  allFields,
  toLessonWorksheet,
  type LessonWorksheet,
  type Worksheet,
} from "@/lib/worksheets";

type Props = {
  value: LessonWorksheet[];
  onChange: (next: LessonWorksheet[]) => void;
  /** "?worksheet=<id>" from the library: added once when the form opens. */
  startWorksheetId?: string;
};

/** Worksheets of the lesson: copies from the library, pictures included, so children can open them. */
export const WorksheetsPicker = ({
  value,
  onChange,
  startWorksheetId,
}: Props) => {
  const { worksheets: own } = useTeacherState();
  const worksheets = useMemo(() => withCatalog(own), [own]);
  const [pickId, setPickId] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });

  const add = async (sheet: Worksheet) => {
    setBusy(true);
    setFailed(false);
    try {
      const copy = await toLessonWorksheet(sheet, loadPhoto);
      const { value: current, onChange: change } = latest.current;
      change([...current.filter((item) => item.id !== copy.id), copy]);
      setPickId("");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (started.current || !startWorksheetId) return;
    const sheet = worksheets.find((item) => item.id === startWorksheetId);
    if (!sheet) return;
    started.current = true;
    if (!latest.current.value.some((item) => item.id === sheet.id)) {
      void add(sheet);
    }
  }, [startWorksheetId, worksheets]);

  const available = worksheets.filter(
    (sheet) => !value.some((item) => item.id === sheet.id),
  );
  const picked = available.find((sheet) => sheet.id === pickId);

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-ink">Воркшіти</legend>
      {value.length > 0 && (
        <ul className="mb-3 flex flex-col gap-2">
          {value.map((sheet) => (
            <li
              key={sheet.id}
              className="flex items-center gap-3 rounded-[16px] border-2 border-brand-500 bg-brand-50 px-3 py-2"
            >
              <FileText
                aria-hidden="true"
                className="size-5 shrink-0 text-brand-700"
              />
              <span className="min-w-0 flex-1 truncate font-bold text-ink">
                {sheet.title}
              </span>
              <span className="shrink-0 text-sm text-ink-muted tabular-nums">
                {allFields(sheet).length}{" "}
                {plural(allFields(sheet).length, "поле", "поля", "полів")}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange(value.filter((item) => item.id !== sheet.id))
                }
                aria-label={`Прибрати «${sheet.title}»`}
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-card hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {worksheets.length === 0 ? (
        <Link
          href="/teacher/worksheets"
          className="text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
        >
          + Створити воркшіт
        </Link>
      ) : (
        available.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-56 flex-1">
              <Select
                value={pickId}
                onChange={(event) => setPickId(event.target.value)}
                aria-label="Воркшіт з бібліотеки"
              >
                <option value="">Обрати воркшіт…</option>
                {available.map((sheet) => (
                  <option key={sheet.id} value={sheet.id}>
                    {sheet.title}
                    {sheet.topic ? ` · ${sheet.topic}` : ""}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="secondary"
              disabled={!picked || busy}
              onClick={() => picked && void add(picked)}
              className="px-4 py-2.5 text-base"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Додати
            </Button>
          </div>
        )
      )}
      {failed && (
        <p role="alert" className="mt-2 text-sm font-semibold text-ink-danger">
          Не вдалося додати воркшіт. Спробуйте ще раз.
        </p>
      )}
    </fieldset>
  );
};
