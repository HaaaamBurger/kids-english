"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { detectMaterial, isHttpUrl } from "@/lib/materials";
import { newId, type Material } from "@/lib/teacher-store";
import { MaterialIcon } from "./material-link";

type MaterialsEditorProps = {
  idPrefix: string;
  materials: Material[];
  onChange: (materials: Material[]) => void;
};

/** Add links (Miro, YouTube, Google, Canva…), see them with the service icon, remove them. */
export const MaterialsEditor = ({ idPrefix, materials, onChange }: MaterialsEditorProps) => {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string>();

  const add = () => {
    const trimmed = url.trim();
    if (!isHttpUrl(trimmed)) {
      setError("Вставте повне посилання, що починається з https://");
      return;
    }
    onChange([...materials, { id: newId(), url: trimmed, title: title.trim() }]);
    setUrl("");
    setTitle("");
    setError(undefined);
  };

  return (
    <div className="flex flex-col gap-3">
      {materials.length > 0 && (
        <ul className="flex flex-col gap-2">
          {materials.map((material) => {
            const { label } = detectMaterial(material.url);
            return (
              <li key={material.id} className="flex items-center gap-3 rounded-[16px] border-2 border-line bg-surface-card px-3 py-2">
                <MaterialIcon url={material.url} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-ink">{material.title || label}</p>
                  <p className="truncate text-xs text-ink-muted">{material.url}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(materials.filter((item) => item.id !== material.id))}
                  aria-label={`Прибрати ${material.title || label}`}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
                >
                  <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid grid-cols-[1fr_1.4fr_auto] items-start gap-2">
        <div>
          <label htmlFor={`${idPrefix}-title`} className="sr-only">
            Назва матеріалу
          </label>
          <TextInput
            id={`${idPrefix}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Назва (необов’язково)"
            autoComplete="off"
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-url`} className="sr-only">
            Посилання на матеріал
          </label>
          <TextInput
            id={`${idPrefix}-url`}
            type="url"
            inputMode="url"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setError(undefined);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
            placeholder="https://miro.com/app/board/…"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${idPrefix}-error` : `${idPrefix}-hint`}
            autoComplete="off"
          />
        </div>
        <Button variant="secondary" onClick={add} className="h-12 py-0 text-base">
          <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Додати
        </Button>
      </div>
      {error ? (
        <p id={`${idPrefix}-error`} className="text-sm font-semibold text-ink-danger">
          {error}
        </p>
      ) : (
        <p id={`${idPrefix}-hint`} className="text-sm text-ink-subtle">
          Miro, YouTube, Google Диск і Документи, Canva, Wordwall, Quizlet або будь-яке посилання. Файли поки — через
          посилання на Google Диск: завантаження файлів з’явиться разом із базою.
        </p>
      )}
    </div>
  );
};
