"use client";

import { Check, Pencil } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { saveTeacherName } from "@/lib/teacher-name";

type NameEditorProps = { name: string; className?: string };

/** The teacher's name with a pencil: click to type a new one, Enter or ✓ saves it. */
export const NameEditor = ({ name, className }: NameEditorProps) => {
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null) {
    return (
      <button
        type="button"
        onClick={() => setDraft(name)}
        className={cn(
          "group inline-flex items-center gap-2 rounded-xl text-left focus-visible:outline-none focus-visible:shadow-focus",
          className,
        )}
      >
        {name || "Як вас звати?"}
        <Pencil
          aria-label="Змінити ім'я"
          className="size-5 opacity-40 transition-opacity group-hover:opacity-100"
          strokeWidth={2.5}
        />
      </button>
    );
  }

  const save = () => {
    saveTeacherName(draft);
    setDraft(null);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="inline-flex items-center gap-2"
    >
      <label className="sr-only" htmlFor="teacher-name">
        Ваше ім’я
      </label>
      <input
        id="teacher-name"
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && setDraft(null)}
        placeholder="Ваше ім'я"
        maxLength={30}
        className={cn(
          "w-64 rounded-xl border-2 border-brand-300 bg-white/90 px-3 py-0.5 focus:border-brand-600 focus:outline-none",
          className,
        )}
      />
      <button
        type="submit"
        aria-label="Зберегти ім'я"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <Check aria-hidden="true" className="size-5" strokeWidth={3} />
      </button>
    </form>
  );
};
