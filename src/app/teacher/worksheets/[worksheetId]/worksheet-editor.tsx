"use client";

import { Check, Eye, Pencil, Plus, Trash2, Upload, Volume2, X } from "lucide-react";
import { useParams } from "next/navigation";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { fieldStyle, PageImage, WorksheetSheet } from "@/components/worksheet-sheet";
import { LEVELS } from "@/lib/catalog/levels";
import { CATALOG_WORKSHEETS } from "@/lib/catalog/worksheets";
import { cn } from "@/lib/cn";
import { deletePhoto } from "@/lib/photo-store";
import { speakEnglish } from "@/lib/speak";
import {
  newId,
  saveWorksheet,
  useIsClient,
  useTeacherState,
} from "@/lib/teacher-store";
import {
  FIELD_KINDS,
  isWorksheetSection,
  WORKSHEET_SECTIONS,
  type Worksheet,
  type WorksheetField,
  type WorksheetFieldKind,
  type WorksheetPage,
} from "@/lib/worksheets";
import { uploadPages } from "../_components/upload-pages";
import { CatalogWorksheet } from "./catalog-worksheet";

const BACK = { href: "/teacher/worksheets", label: "Воркшіти" };
const KINDS = Object.keys(FIELD_KINDS) as WorksheetFieldKind[];
/** Default size of a new field, as shares of the page width. */
const DEFAULT_WIDTH: Record<WorksheetFieldKind, number> = {
  write: 18,
  choice: 18,
  open: 40,
  listen: 8,
};
/** Default height, as a share of the page width (turned into a share of its height). */
const DEFAULT_HEIGHT: Record<WorksheetFieldKind, number> = {
  write: 4.5,
  choice: 4.5,
  open: 9,
  listen: 8,
};
const MIN_SIZE = 2;
const NUDGE = 0.5;
const NUDGE_BIG = 2;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 10) / 10;

export const WorksheetEditor = () => {
  const { worksheetId } = useParams<{ worksheetId: string }>();
  const { worksheets } = useTeacherState();
  const isClient = useIsClient();
  if (!isClient) return null;
  const ready = CATALOG_WORKSHEETS.find((item) => item.id === worksheetId);
  if (ready) {
    return (
      <>
        <PageHeader title={ready.title} back={BACK} />
        <CatalogWorksheet sheet={ready} />
      </>
    );
  }
  const sheet = worksheets.find((item) => item.id === worksheetId);
  if (!sheet) return <PageHeader title="Воркшіт не знайдено" back={BACK} />;
  return <EditorBody key={sheet.id} sheet={sheet} />;
};

type Selection = { pageId: string; fieldId: string } | null;
type Drag = {
  mode: "move" | "resize";
  pageId: string;
  fieldId: string;
  startX: number;
  startY: number;
  start: WorksheetField;
  rect: DOMRect;
};

const contentOf = (
  sheet: Pick<Worksheet, "title" | "topic" | "section" | "level" | "pages">,
) => JSON.stringify([sheet.title, sheet.topic, sheet.section, sheet.level, sheet.pages]);

const EditorBody = ({ sheet }: { sheet: Worksheet }) => {
  const [title, setTitle] = useState(sheet.title);
  const [topic, setTopic] = useState(sheet.topic);
  const [section, setSection] = useState(sheet.section);
  const [level, setLevel] = useState(sheet.level);
  const [pages, setPages] = useState(sheet.pages);
  const [tool, setTool] = useState<WorksheetFieldKind>("write");
  const [selected, setSelected] = useState<Selection>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const drag = useRef<Drag | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty = contentOf({ title, topic, section, level, pages }) !== contentOf(sheet);
  const selectedPage = pages.find((page) => page.id === selected?.pageId);
  const selectedField = selectedPage?.fields.find(
    (field) => field.id === selected?.fieldId,
  );

  const updateField = (
    pageId: string,
    fieldId: string,
    patch: Partial<WorksheetField>,
  ) =>
    setPages((prev) =>
      prev.map((page) =>
        page.id === pageId
          ? {
              ...page,
              fields: page.fields.map((field) =>
                field.id === fieldId ? { ...field, ...patch } : field,
              ),
            }
          : page,
      ),
    );

  const removeField = (pageId: string, fieldId: string) => {
    setPages((prev) =>
      prev.map((page) =>
        page.id === pageId
          ? { ...page, fields: page.fields.filter((field) => field.id !== fieldId) }
          : page,
      ),
    );
    setSelected(null);
  };

  /** A new field of the chosen kind, centred on (x, y) in shares of the page. */
  const addField = (page: WorksheetPage, x: number, y: number) => {
    const w = DEFAULT_WIDTH[tool];
    const h = (DEFAULT_HEIGHT[tool] * page.width) / page.height;
    const field: WorksheetField = {
      id: newId(),
      kind: tool,
      x: round(clamp(x - w / 2, 0, 100 - w)),
      y: round(clamp(y - h / 2, 0, 100 - h)),
      w,
      h: round(h),
      ...(tool === "choice" ? { options: ["", ""], correct: 0 } : {}),
    };
    setPages((prev) =>
      prev.map((item) =>
        item.id === page.id ? { ...item, fields: [...item.fields, field] } : item,
      ),
    );
    setSelected({ pageId: page.id, fieldId: field.id });
  };

  const placeOnPage = (event: PointerEvent<HTMLDivElement>, page: WorksheetPage) => {
    if (event.target !== event.currentTarget && !(event.target instanceof HTMLImageElement))
      return;
    const rect = event.currentTarget.getBoundingClientRect();
    addField(
      page,
      ((event.clientX - rect.left) / rect.width) * 100,
      ((event.clientY - rect.top) / rect.height) * 100,
    );
  };

  const startDrag = (
    event: PointerEvent<HTMLElement>,
    mode: Drag["mode"],
    page: WorksheetPage,
    field: WorksheetField,
  ) => {
    event.stopPropagation();
    const canvas = event.currentTarget.closest("[data-page]");
    if (!canvas) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelected({ pageId: page.id, fieldId: field.id });
    drag.current = {
      mode,
      pageId: page.id,
      fieldId: field.id,
      startX: event.clientX,
      startY: event.clientY,
      start: field,
      rect: canvas.getBoundingClientRect(),
    };
  };

  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current) return;
    const dx = ((event.clientX - current.startX) / current.rect.width) * 100;
    const dy = ((event.clientY - current.startY) / current.rect.height) * 100;
    const { start } = current;
    updateField(
      current.pageId,
      current.fieldId,
      current.mode === "move"
        ? {
            x: round(clamp(start.x + dx, 0, 100 - start.w)),
            y: round(clamp(start.y + dy, 0, 100 - start.h)),
          }
        : {
            w: round(clamp(start.w + dx, MIN_SIZE, 100 - start.x)),
            h: round(clamp(start.h + dy, MIN_SIZE, 100 - start.y)),
          },
    );
  };

  const fieldKeys = (
    event: KeyboardEvent<HTMLButtonElement>,
    page: WorksheetPage,
    field: WorksheetField,
  ) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeField(page.id, field.id);
      return;
    }
    const step = event.shiftKey ? NUDGE_BIG : NUDGE;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    updateField(page.id, field.id, {
      x: round(clamp(field.x + move[0], 0, 100 - field.w)),
      y: round(clamp(field.y + move[1], 0, 100 - field.h)),
    });
  };

  const addPages = async (files: File[]) => {
    setBusy(true);
    try {
      const added = await uploadPages(files);
      setPages((prev) => [...prev, ...added]);
    } finally {
      setBusy(false);
    }
  };

  const removePage = (page: WorksheetPage) => {
    if (!window.confirm("Видалити цю сторінку разом з її полями?")) return;
    setPages((prev) => prev.filter((item) => item.id !== page.id));
    setSelected(null);
  };

  const save = () => {
    const kept = new Set(pages.map((page) => page.photoId));
    sheet.pages.forEach((page) => {
      if (page.photoId && !kept.has(page.photoId)) void deletePhoto(page.photoId);
    });
    saveWorksheet({
      id: sheet.id,
      title: title.trim() || "Воркшіт",
      topic: topic.trim(),
      section,
      level,
      pages,
      createdAt: sheet.createdAt,
    });
  };

  const numbers = new Map(
    pages.flatMap((page) => page.fields).map((field, index) => [field.id, index + 1]),
  );

  return (
    <>
      <PageHeader
        title={title.trim() || "Воркшіт"}
        back={BACK}
        actions={
          <Button onClick={save} disabled={!dirty}>
            <Check aria-hidden="true" className="size-5" strokeWidth={2.75} />
            {dirty ? "Зберегти" : "Збережено"}
          </Button>
        }
      />

      <div className="sticky top-0 z-20 mb-4 flex flex-wrap items-center gap-2 rounded-[20px] border-2 border-line bg-surface-card/95 p-2 backdrop-blur">
        {!preview && (
          <div role="radiogroup" aria-label="Яке поле додати" className="flex flex-wrap gap-1">
            {KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                role="radio"
                aria-checked={tool === kind}
                onClick={() => setTool(kind)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                  tool === kind
                    ? "bg-brand-600 text-white"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                )}
              >
                <span aria-hidden="true">{FIELD_KINDS[kind].icon}</span>
                {FIELD_KINDS[kind].title}
              </button>
            ))}
          </div>
        )}
        <Button
          variant="secondary"
          onClick={() => {
            setPreview(!preview);
            setSelected(null);
          }}
          aria-pressed={preview}
          className="ml-auto px-4 py-2 text-sm"
        >
          {preview ? (
            <Pencil aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
          {preview ? "Редагувати" : "Як бачить дитина"}
        </Button>
      </div>

      {preview ? (
        <PreviewSheet title={title} pages={pages} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="flex flex-col gap-5">
            {pages.map((page, pageIndex) => (
              <div key={page.id} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-ink-muted">
                    Сторінка {pageIndex + 1}
                  </p>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => addField(page, 50, 50)}
                      className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-bold text-ink-brand hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
                    >
                      <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
                      {FIELD_KINDS[tool].title}
                    </button>
                    {pages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePage(page)}
                        aria-label={`Видалити сторінку ${pageIndex + 1}`}
                        className="flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
                      >
                        <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.5} />
                      </button>
                    )}
                  </div>
                </div>
                <div
                  data-page
                  onPointerDown={(event) => placeOnPage(event, page)}
                  className="relative w-full cursor-crosshair touch-none overflow-hidden rounded-[16px] border-2 border-line bg-white [container-type:inline-size]"
                  style={{ aspectRatio: `${page.width} / ${page.height}` }}
                >
                  <PageImage page={page} alt={`Сторінка ${pageIndex + 1}`} />
                  {page.fields.map((field) => (
                    <EditorField
                      key={field.id}
                      field={field}
                      page={page}
                      number={numbers.get(field.id) ?? 0}
                      active={selected?.fieldId === field.id}
                      onPointerDown={(event, mode) =>
                        startDrag(event, mode, page, field)
                      }
                      onPointerMove={moveDrag}
                      onPointerUp={() => {
                        drag.current = null;
                      }}
                      onKeyDown={(event) => fieldKeys(event, page, field)}
                      onFocus={() =>
                        setSelected({ pageId: page.id, fieldId: field.id })
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
            <Button
              variant="secondary"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="self-start"
            >
              <Upload aria-hidden="true" className="size-5" strokeWidth={2.5} />
              Додати сторінку
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => {
                void addPages([...(event.target.files ?? [])]);
                event.target.value = "";
              }}
            />
          </div>

          <div className="lg:sticky lg:top-20">
            {selectedPage && selectedField ? (
              <FieldPanel
                key={selectedField.id}
                field={selectedField}
                number={numbers.get(selectedField.id) ?? 0}
                onChange={(patch) =>
                  updateField(selectedPage.id, selectedField.id, patch)
                }
                onRemove={() => removeField(selectedPage.id, selectedField.id)}
                onClose={() => setSelected(null)}
              />
            ) : (
              <Card className="flex flex-col gap-4 p-4">
                <Field label="Назва" htmlFor="worksheet-title">
                  <TextInput
                    id="worksheet-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    autoComplete="off"
                  />
                </Field>
                <Field label="Тема" htmlFor="worksheet-topic">
                  <TextInput
                    id="worksheet-topic"
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    placeholder="Food, There is / There are"
                    autoComplete="off"
                  />
                </Field>
                <Field label="Розділ" htmlFor="worksheet-section">
                  <Select
                    id="worksheet-section"
                    value={section ?? ""}
                    onChange={(event) => {
                      const value = event.target.value;
                      setSection(isWorksheetSection(value) ? value : undefined);
                    }}
                  >
                    <option value="">—</option>
                    {Object.entries(WORKSHEET_SECTIONS).map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Рівень" htmlFor="worksheet-level">
                  <Select
                    id="worksheet-level"
                    value={level ?? ""}
                    onChange={(event) =>
                      setLevel(LEVELS.find((item) => item === event.target.value))
                    }
                  >
                    <option value="">—</option>
                    {LEVELS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </Field>
                <p className="text-sm text-ink-muted">
                  Клацніть на сторінці, де має бути поле.
                </p>
              </Card>
            )}
          </div>
        </div>
      )}
    </>
  );
};

type EditorFieldProps = {
  field: WorksheetField;
  page: WorksheetPage;
  number: number;
  active: boolean;
  onPointerDown: (event: PointerEvent<HTMLElement>, mode: Drag["mode"]) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
  onFocus: () => void;
};

const fieldPreview = (field: WorksheetField) => {
  if (field.kind === "write") return field.answer ?? "";
  if (field.kind === "choice") return field.options?.[field.correct ?? 0] ?? "";
  return "";
};

const EditorField = ({
  field,
  page,
  number,
  active,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onKeyDown,
  onFocus,
}: EditorFieldProps) => (
  <div
    className={cn(
      "absolute rounded-[6px] border-2",
      active
        ? "z-10 border-brand-700 bg-brand-200/80"
        : "border-brand-500 bg-brand-100/70",
    )}
    style={fieldStyle(field, page)}
  >
    <button
      type="button"
      onPointerDown={(event) => onPointerDown(event, "move")}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      className="flex size-full cursor-move items-center gap-[0.3em] overflow-hidden px-[0.3em] text-left font-bold whitespace-nowrap text-brand-900 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <span className="sr-only">Поле </span>
      <span className="shrink-0 rounded-[4px] bg-brand-700 px-[0.3em] text-[0.7em] text-white">
        {number}
      </span>
      <span className="sr-only">: {FIELD_KINDS[field.kind].title} </span>
      {field.kind === "listen" ? (
        <Volume2 aria-hidden="true" className="size-[1.2em] shrink-0" />
      ) : (
        <span className="truncate">{fieldPreview(field)}</span>
      )}
    </button>
    <span
      aria-hidden="true"
      onPointerDown={(event) => onPointerDown(event, "resize")}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="absolute -right-1.5 -bottom-1.5 size-3.5 cursor-nwse-resize rounded-[3px] border-2 border-white bg-brand-700"
    />
  </div>
);

type FieldPanelProps = {
  field: WorksheetField;
  number: number;
  onChange: (patch: Partial<WorksheetField>) => void;
  onRemove: () => void;
  onClose: () => void;
};

const FieldPanel = ({ field, number, onChange, onRemove, onClose }: FieldPanelProps) => {
  const options = field.options ?? ["", ""];
  return (
    <section
      aria-label={`Поле ${number}`}
      className="flex flex-col gap-4 rounded-[20px] border-2 border-brand-300 bg-surface-card p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-ink">Поле {number}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрити"
          className="flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </button>
      </div>
      <div role="radiogroup" aria-label="Вид поля" className="grid grid-cols-2 gap-1.5">
        {KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={field.kind === kind}
            onClick={() =>
              onChange({
                kind,
                ...(kind === "choice" && !field.options
                  ? { options: ["", ""], correct: 0 }
                  : {}),
              })
            }
            className={cn(
              "flex items-center gap-1.5 rounded-[12px] border-2 px-2 py-1.5 text-left text-xs font-bold focus-visible:outline-none focus-visible:shadow-focus",
              field.kind === kind
                ? "border-brand-500 bg-brand-50 text-brand-800"
                : "border-line text-ink-muted hover:bg-surface-muted",
            )}
          >
            <span aria-hidden="true">{FIELD_KINDS[kind].icon}</span>
            {FIELD_KINDS[kind].title}
          </button>
        ))}
      </div>

      {field.kind === "write" && (
        <Field
          label="Правильна відповідь"
          htmlFor="field-answer"
          hint="Кілька — через /. Порожньо — перевірите самі."
        >
          <TextInput
            id="field-answer"
            lang="en"
            value={field.answer ?? ""}
            onChange={(event) => onChange({ answer: event.target.value })}
            autoComplete="off"
            autoFocus
            aria-describedby="field-answer-hint"
          />
        </Field>
      )}

      {field.kind === "choice" && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-bold text-ink">
            Варіанти · позначте правильний
          </legend>
          {options.map((option, index) => (
            <div
              key={index}
              className={cn(
                "flex items-center gap-2 rounded-[14px] border-2 px-2",
                field.correct === index ? "border-lime-500" : "border-line",
              )}
            >
              <input
                type="radio"
                name="field-correct"
                checked={field.correct === index}
                onChange={() => onChange({ correct: index })}
                aria-label={`Правильний — варіант ${index + 1}`}
                className="size-5 shrink-0 accent-lime-600"
              />
              <input
                lang="en"
                value={option}
                onChange={(event) =>
                  onChange({
                    options: options.map((item, i) =>
                      i === index ? event.target.value : item,
                    ),
                  })
                }
                aria-label={`Варіант ${index + 1}`}
                autoComplete="off"
                autoFocus={index === 0 && !option}
                className="min-w-0 flex-1 bg-transparent py-2 font-semibold text-ink focus:outline-none"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      options: options.filter((_, i) => i !== index),
                      correct:
                        (field.correct ?? 0) > index
                          ? (field.correct ?? 0) - 1
                          : field.correct === index
                            ? 0
                            : field.correct,
                    })
                  }
                  aria-label={`Прибрати варіант ${index + 1}`}
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
                >
                  <X aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange({ options: [...options, ""] })}
            className="flex items-center gap-1 self-start rounded-full px-2 py-1 text-sm font-bold text-ink-brand hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
            Варіант
          </button>
        </fieldset>
      )}

      {(field.kind === "write" || field.kind === "choice") && (
        <Field label="Чому так" htmlFor="field-why">
          <TextArea
            id="field-why"
            value={field.why ?? ""}
            onChange={(event) => onChange({ why: event.target.value })}
            placeholder="Є «now» — це Present Continuous."
            className="min-h-20"
          />
        </Field>
      )}

      {field.kind === "open" && (
        <p className="text-sm text-ink-muted">Відповідь перевірите самі.</p>
      )}

      {field.kind === "listen" && (
        <Field label="Що озвучити" htmlFor="field-listen">
          <TextArea
            id="field-listen"
            lang="en"
            value={field.text ?? ""}
            onChange={(event) => onChange({ text: event.target.value })}
            placeholder="I have got a red apple."
            className="min-h-24"
            autoFocus
          />
          <Button
            variant="secondary"
            onClick={() => speakEnglish(field.text ?? "")}
            disabled={!field.text?.trim()}
            className="self-start px-4 py-2 text-sm"
          >
            <Volume2 aria-hidden="true" className="size-4" />
            Послухати
          </Button>
        </Field>
      )}

      <Button
        variant="secondary"
        onClick={onRemove}
        className="self-start px-4 py-2 text-sm text-ink-danger"
      >
        <Trash2 aria-hidden="true" className="size-4" />
        Видалити поле
      </Button>
    </section>
  );
};

/** The teacher tries the worksheet as a child: fill in, check, start again. */
const PreviewSheet = ({ title, pages }: { title: string; pages: WorksheetPage[] }) => {
  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <WorksheetSheet
        title={title}
        pages={pages}
        values={values}
        checked={checked}
        onChange={(fieldId, value) =>
          setValues((prev) => ({ ...prev, [fieldId]: value }))
        }
      />
      <div className="flex gap-2">
        <Button onClick={() => setChecked(true)} disabled={checked}>
          Перевірити
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setValues({});
            setChecked(false);
          }}
        >
          Спочатку
        </Button>
      </div>
    </div>
  );
};
