"use client";

import { Trash2, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type DeleteGroupCardProps = {
  groupName: string;
  lessonCount: number;
  onDelete: () => void;
};

export const DeleteGroupCard = ({
  groupName,
  lessonCount,
  onDelete,
}: DeleteGroupCardProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);

  // Focus the safe choice so Enter never deletes by accident.
  const open = () => {
    dialogRef.current?.showModal();
    keepButtonRef.current?.focus();
  };
  const close = () => dialogRef.current?.close();

  return (
    <Card className="mt-6 flex items-center justify-between gap-6 border-ink-danger/30 p-6">
      <div>
        <h2 className="font-display text-xl font-bold text-ink">
          Видалити групу
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Разом із групою зникнуть усі її уроки й домашні. Скасувати це не
          можна.
        </p>
      </div>
      <button
        type="button"
        onClick={open}
        className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full border-2 border-ink-danger px-5 font-bold text-ink-danger transition-[transform,background-color] hover:bg-ink-danger/10 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
      >
        <Trash2 aria-hidden="true" className="size-5" strokeWidth={2.25} />
        Видалити групу
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-group-title"
        aria-describedby="delete-group-text"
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
            <h2
              id="delete-group-title"
              className="pr-10 font-display text-2xl font-bold"
            >
              Видалити «{groupName}»?
            </h2>
            <p id="delete-group-text" className="mt-2 text-ink-muted">
              {lessonCount > 0
                ? `Разом із групою зникнуть ${lessonCount} ${lessonCount === 1 ? "урок чи домашнє" : "уроків і домашніх"}. `
                : ""}
              Скасувати це не можна.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <Button ref={keepButtonRef} variant="secondary" onClick={close}>
              Залишити
            </Button>
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-2 rounded-full bg-ink-danger px-6 py-3 text-lg font-bold text-white transition-[transform,background-color] hover:bg-ink-danger/90 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]"
            >
              Видалити
            </button>
          </div>
        </div>
      </dialog>
    </Card>
  );
};
