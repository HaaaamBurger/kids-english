"use client";

import { Trash2, X } from "lucide-react";
import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { removeStudent, type Student } from "@/lib/teacher-store";

type DeleteStudentButtonProps = {
  student: Student;
  /** "icon" sits in a list row; "text" is the button on the student's page. */
  look?: "icon" | "text";
  onDeleted?: () => void;
};

/** Removes a child from the group with all their results; asks first, the safe choice focused. */
export const DeleteStudentButton = ({
  student,
  look = "text",
  onDeleted,
}: DeleteStudentButtonProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialogRef.current?.showModal();
          keepRef.current?.focus();
        }}
        aria-label={
          look === "icon" ? `Видалити учня ${student.name}` : undefined
        }
        title={look === "icon" ? "Видалити учня" : undefined}
        className={cn(
          "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-bold text-ink-danger hover:bg-pink-100 focus-visible:outline-none focus-visible:shadow-focus",
          look === "icon" ? "size-10" : "px-4 py-2 text-sm",
        )}
      >
        <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.25} />
        {look === "text" && "Видалити учня"}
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
              Видалити учня «{student.name}»?
            </h2>
            <p id={textId} className="mt-2 text-ink-muted">
              Разом з учнем зникнуть усі результати, скарби, легендарки й
              прогрес слів. Місце в групі звільниться. Скасувати це не можна.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <Button ref={keepRef} variant="secondary" onClick={close}>
              Залишити
            </Button>
            <button
              type="button"
              onClick={() => {
                close();
                removeStudent(student.id);
                onDeleted?.();
              }}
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
