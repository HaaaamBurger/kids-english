"use client";

import { Trash2, X } from "lucide-react";
import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { isOwnBook, type Book } from "@/lib/catalog/books";
import { cn } from "@/lib/cn";
import { removeBook, setBookHidden } from "@/lib/teacher-store";

type DeleteBookButtonProps = {
  book: Book;
  onDeleted?: () => void;
  className?: string;
};

/**
 * "Видалити" for any book in "Мої книги". The teacher's own book is deleted with its units;
 * a catalog book (Go Getter…) only leaves the list and can be brought back. Asks first.
 */
export const DeleteBookButton = ({
  book,
  onDeleted,
  className,
}: DeleteBookButtonProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();
  const own = isOwnBook(book.id);
  const close = () => dialogRef.current?.close();

  const confirm = () => {
    close();
    if (own) removeBook(book.id);
    else setBookHidden(book.id, true);
    onDeleted?.();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialogRef.current?.showModal();
          keepRef.current?.focus();
        }}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-ink-danger hover:bg-pink-100 focus-visible:outline-none focus-visible:shadow-focus",
          className,
        )}
      >
        <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.25} />
        Видалити<span className="sr-only"> {book.title}</span>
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
              Видалити «{book.title}»?
            </h2>
            <p id={textId} className="mt-2 text-ink-muted">
              {own
                ? "Зникнуть і всі заповнені юніти цієї книги. Уроки й домашні, які вже створені, залишаться. Скасувати це не можна."
                : "Книга зникне з «Моїх книг». Заповнені юніти, уроки й домашні залишаться, а книгу можна повернути внизу списку."}
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <Button ref={keepRef} variant="secondary" onClick={close}>
              Залишити
            </Button>
            <button
              type="button"
              onClick={confirm}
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
