"use client";

import { BookOpen, CloudUpload, FileText, X } from "lucide-react";
import { useState, type DragEvent } from "react";
import { Field, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";

const ACCEPTED_TYPES = ".pdf,.jpg,.jpeg,.png,.webp";
const MAX_FILE_MB = 50;

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} КБ`
    : `${(bytes / 1024 / 1024).toFixed(1)} МБ`;

const titleFromFileName = (fileName: string) =>
  fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();

type BookUploadProps = {
  title: string;
  onTitleChange: (title: string) => void;
  titleError?: string;
};

/**
 * Teacher's own book. The file stays in this browser tab for now: there is no server yet,
 * so only the title is saved with the group. AI will read units from the file later.
 */
export const BookUpload = ({
  title,
  onTitleChange,
  titleError,
}: BookUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string>();
  const [isDragging, setIsDragging] = useState(false);

  const acceptFile = (next: File | undefined) => {
    if (!next) return;
    if (next.size > MAX_FILE_MB * 1024 * 1024) {
      setFileError(`Файл завеликий: до ${MAX_FILE_MB} МБ`);
      return;
    }
    setFileError(undefined);
    setFile(next);
    if (!title.trim()) onTitleChange(titleFromFileName(next.name));
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    acceptFile(event.dataTransfer.files[0]);
  };

  return (
    <div className="grid grid-cols-[1fr_1.2fr] gap-6 rounded-[20px] bg-brand-50 p-5">
      <div className="flex flex-col gap-4">
        <Field
          label="Назва підручника"
          htmlFor="custom-book-title"
          hint="Так група бачитиме його у списку"
          error={titleError}
        >
          <TextInput
            id="custom-book-title"
            icon={BookOpen}
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            aria-invalid={Boolean(titleError)}
            aria-describedby={
              titleError ? "custom-book-title-error" : "custom-book-title-hint"
            }
            className="bg-surface-card"
            autoComplete="off"
          />
        </Field>
        <p className="text-xs leading-relaxed text-ink-muted">
          Файл поки лишається у вашому браузері: сервера ще немає. Пізніше AI
          прочитає з нього юніти й слова. Учні й батьки сторінок підручника не
          бачать.
        </p>
      </div>

      {file ? (
        <div className="flex items-center gap-4 self-center rounded-[20px] border-2 border-brand-200 bg-surface-card p-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
            <FileText
              aria-hidden="true"
              className="size-6"
              strokeWidth={2.25}
            />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-ink">{file.name}</p>
            <p className="text-sm text-ink-muted">{formatSize(file.size)}</p>
          </div>
          <button
            type="button"
            onClick={() => setFile(null)}
            aria-label={`Прибрати файл ${file.name}`}
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <label
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed px-6 py-7 text-center transition-colors has-focus-visible:shadow-focus",
              isDragging
                ? "border-brand-600 bg-brand-100"
                : "border-line-control bg-surface-card hover:bg-brand-50",
            )}
          >
            <input
              type="file"
              aria-label="Файл підручника"
              accept={ACCEPTED_TYPES}
              onChange={(event) => acceptFile(event.target.files?.[0])}
              aria-describedby="book-file-hint"
              className="sr-only"
            />
            <span className="flex size-12 items-center justify-center rounded-full bg-lime-200 text-lime-700">
              <CloudUpload
                aria-hidden="true"
                className="size-6"
                strokeWidth={2.25}
              />
            </span>
            <span className="font-bold text-ink">
              Перетягніть файл або оберіть його
            </span>
            <span id="book-file-hint" className="text-sm text-ink-muted">
              PDF або фото сторінок, до {MAX_FILE_MB} МБ. Можна лише сторінку
              словника.
            </span>
          </label>
          {fileError && (
            <p role="alert" className="text-sm font-semibold text-ink-danger">
              {fileError}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
