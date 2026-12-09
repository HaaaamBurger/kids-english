"use client";

import { Trash2, X } from "lucide-react";
import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { removeLesson, type Lesson } from "@/lib/teacher-store";

/** Small "Видалити" on a lesson card; asks first, with the safe choice focused. */
export const DeleteLessonButton = ({
  lesson,
  onDeleted,
}: {
  lesson: Lesson;
  onDeleted: () => void;
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();
  const what = lesson.kind === "homework" ? "домашнє" : "урок";

  const open = () => {
    dialogRef.current?.showModal();
    keepButtonRef.current?.focus();
  };
  const close = () => dialogRef.current?.close();
  const remove = () => {
    close();
    removeLesson(lesson.id);
    onDeleted();
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold text-ink-danger hover:bg-pink-100 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.25} />
        Видалити<span className="sr-only">: {lesson.topic}</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={textId}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-auto w-full max-w-md rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="relative flex flex-col gap-5 p-7">
          <button
            type="button"
            onClick={close}
            aria-label="Закрити"
            className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
          <span className="flex size-14 items-center justify-center rounded-2xl bg-pink-100 text-ink-danger">
            <Trash2 aria-hidden="true" className="size-7" strokeWidth={2.25} />
          </span>
          <div>
            <h2 id={titleId} className="pr-10 font-display text-2xl font-bold">
              Видалити {what} «{lesson.topic}»?
            </h2>
            <p id={textId} className="mt-2 text-ink-muted">
              Діти більше не побачать його у своєму світі. Скарби, які вже
              отримали, залишаться. Скасувати це не можна.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <Button ref={keepButtonRef} variant="secondary" onClick={close}>
              Залишити
            </Button>
            <button
              type="button"
              onClick={remove}
              className="inline-flex items-center gap-2 rounded-full bg-ink-danger px-6 py-3 text-lg font-bold text-white transition-[transform,background-color] hover:bg-ink-danger/90 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
            >
              Видалити
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
};
