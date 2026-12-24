"use client";

import { Globe, Link2, Plus, Upload, X } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { LEVELS, type Level } from "@/lib/catalog/levels";
import { publishVideo, storeVideoFile } from "@/lib/shared-base";
import { saveVideo } from "@/lib/teacher-store";
import {
  isLink,
  MAX_VIDEO_BYTES,
  VIDEO_TYPES,
  type TeacherVideo,
} from "@/lib/videos";
import {
  isWorksheetSection,
  WORKSHEET_SECTIONS,
} from "@/lib/worksheets";

type Source = "link" | "file";
type Step = "form" | "publish";

const isLevel = (value: string): value is Level =>
  (LEVELS as readonly string[]).includes(value);

/** "Додати відео": a link or a file, then the offer to share it in the base. */
export const AddVideoDialog = ({
  onDone,
}: {
  onDone: (message: string) => void;
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const formId = useId();
  const [step, setStep] = useState<Step>("form");
  const [source, setSource] = useState<Source>("link");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState("");
  const [section, setSection] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<TeacherVideo | null>(null);

  const reset = () => {
    setStep("form");
    setLink("");
    setFile(null);
    setTitle("");
    setTopic("");
    setLevel("");
    setSection("");
    setError("");
    setSaved(null);
  };
  const open = () => {
    reset();
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  const sourceError = () => {
    if (source === "link") return isLink(link) ? "" : "Вставте посилання на відео.";
    if (!file) return "Виберіть файл відео.";
    if (!VIDEO_TYPES.includes(file.type)) return "Підходять файли MP4, MOV або WebM.";
    if (file.size > MAX_VIDEO_BYTES)
      return "Файл більший за 50 МБ. Завантажте відео на YouTube і вставте посилання.";
    return "";
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const problem = sourceError() || (title.trim() ? "" : "Напишіть назву.");
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const id = crypto.randomUUID();
      const stored =
        source === "file" && file ? await storeVideoFile(file, id) : { url: link.trim() };
      const video = saveVideo({
        id,
        title: title.trim(),
        topic: topic.trim(),
        level: isLevel(level) ? level : undefined,
        section: isWorksheetSection(section) ? section : undefined,
        ...stored,
        createdAt: new Date().toISOString(),
      });
      setSaved(video);
      setStep("publish");
    } catch {
      setError("Не вдалося зберегти відео. Спробуйте ще раз.");
    } finally {
      setBusy(false);
    }
  };

  const answerPublish = async (share: boolean) => {
    if (!saved) return;
    if (!share) {
      close();
      onDone("Відео збережено");
      return;
    }
    setBusy(true);
    try {
      await publishVideo(saved);
      saveVideo({ ...saved, publishedAt: new Date().toISOString() });
      close();
      onDone("Відео опубліковано");
    } catch {
      setError("Не вдалося опублікувати. Спробуйте пізніше з картки відео.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button onClick={open} className="h-12 py-0">
        <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
        Додати відео
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget && !busy) close();
        }}
        className="m-auto w-full max-w-lg rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="relative flex flex-col gap-5 p-7">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            aria-label="Закрити"
            className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>

          {step === "form" ? (
            <form id={formId} onSubmit={save} noValidate className="flex flex-col gap-5">
              <h2 id={titleId} className="pr-10 font-display text-2xl font-bold">
                Нове відео
              </h2>
              <div
                role="radiogroup"
                aria-label="Звідки відео"
                className="grid grid-cols-2 gap-2 rounded-full bg-surface-muted p-1"
              >
                {(
                  [
                    ["link", "Посилання", Link2],
                    ["file", "Файл", Upload],
                  ] as const
                ).map(([value, label, Icon]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={source === value}
                    onClick={() => {
                      setSource(value);
                      setError("");
                    }}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-full py-2.5 font-bold transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                      source === value
                        ? "bg-surface-card text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" strokeWidth={2.5} />
                    {label}
                  </button>
                ))}
              </div>

              {source === "link" ? (
                <Field label="Посилання" htmlFor={`${formId}-link`}>
                  <TextInput
                    id={`${formId}-link`}
                    type="url"
                    value={link}
                    onChange={(event) => setLink(event.target.value)}
                    placeholder="https://youtube.com/…"
                    autoFocus
                  />
                </Field>
              ) : (
                <Field label="Файл" htmlFor={`${formId}-file`} hint="MP4, MOV або WebM, до 50 МБ">
                  <input
                    id={`${formId}-file`}
                    type="file"
                    accept={VIDEO_TYPES.join(",")}
                    aria-describedby={`${formId}-file-hint`}
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    className="w-full rounded-block border-2 border-dashed border-line-control bg-surface-muted px-4 py-3 font-semibold text-ink file:mr-3 file:rounded-full file:border-0 file:bg-brand-100 file:px-4 file:py-1.5 file:font-bold file:text-brand-800 focus:border-brand-500 focus:shadow-focus focus:outline-none"
                  />
                </Field>
              )}

              <Field label="Назва" htmlFor={`${formId}-title`}>
                <TextInput
                  id={`${formId}-title`}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={120}
                />
              </Field>
              <Field label="Тема" htmlFor={`${formId}-topic`}>
                <TextInput
                  id={`${formId}-topic`}
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="Food, there is / there are"
                  maxLength={200}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Рівень" htmlFor={`${formId}-level`}>
                  <Select
                    id={`${formId}-level`}
                    value={level}
                    onChange={(event) => setLevel(event.target.value)}
                  >
                    <option value="">—</option>
                    {LEVELS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Розділ" htmlFor={`${formId}-section`}>
                  <Select
                    id={`${formId}-section`}
                    value={section}
                    onChange={(event) => setSection(event.target.value)}
                  >
                    <option value="">—</option>
                    {Object.entries(WORKSHEET_SECTIONS).map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              {error && (
                <p role="alert" className="font-semibold text-ink-danger">
                  {error}
                </p>
              )}
              <div className="flex justify-end">
                <Button type="submit" disabled={busy}>
                  {busy ? "Зберігаю…" : "Зберегти"}
                </Button>
              </div>
            </form>
          ) : (
            <>
              <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                <Globe aria-hidden="true" className="size-7" strokeWidth={2.25} />
              </span>
              <div>
                <h2 id={titleId} className="pr-10 font-display text-2xl font-bold text-balance">
                  Опублікувати у спільну базу, щоб інші могли знайти?
                </h2>
                <p className="mt-2 text-ink-muted">
                  Інші вчителі знайдуть «{saved?.title}» за темою і рівнем.
                </p>
              </div>
              {error && (
                <p role="alert" className="font-semibold text-ink-danger">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-3">
                <Button variant="secondary" onClick={() => answerPublish(false)} disabled={busy}>
                  Ні, лише мені
                </Button>
                <Button onClick={() => answerPublish(true)} disabled={busy} autoFocus>
                  {busy ? "Публікую…" : "Так, опублікувати"}
                </Button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
};
