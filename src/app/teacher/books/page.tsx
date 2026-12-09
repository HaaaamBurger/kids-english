"use client";

import { BookOpen, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { allBooks, isOwnBook, type Book } from "@/lib/catalog/books";
import { cn } from "@/lib/cn";
import { DeleteBookButton } from "./_components/delete-book-button";
import {
  newId,
  saveBook,
  setBookHidden,
  useIsClient,
  useTeacherState,
  type UnitContent,
} from "@/lib/teacher-store";

const isFilled = (content?: UnitContent) =>
  Boolean(
    content &&
    (content.vocabulary.length > 0 ||
      content.sections?.length ||
      content.grammars?.length),
  );

const BooksPage = () => {
  const { books, units, groups, hiddenBookIds } = useTeacherState();
  const isClient = useIsClient();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string>();

  if (!isClient) return null;

  const usedBookIds = new Set(groups.map((group) => group.bookId));
  const hidden = new Set(hiddenBookIds);
  const everything = allBooks(books);
  const list = everything
    .filter((book) => !hidden.has(book.id))
    .toSorted(
      (a, b) => Number(usedBookIds.has(b.id)) - Number(usedBookIds.has(a.id)),
    );
  const hiddenBooks = everything.filter((book) => hidden.has(book.id));

  const addBook = (event: FormEvent) => {
    event.preventDefault();
    const name = title.trim();
    if (!name) {
      setError("Напишіть назву книги");
      document.getElementById("new-book-title")?.focus();
      return;
    }
    const id = `own-${newId()}`;
    saveBook({
      id,
      title: name,
      units: [],
      createdAt: new Date().toISOString(),
    });
    router.push(`/teacher/books/${id}`);
  };

  return (
    <>
      <PageHeader
        title="Мої книги"
        description="Книга → юніти → теми уроків 1.1, 1.2… Заповніть юніти один раз (PDF через ШІ або вставивши текст), і уроки з домашніми збираються з них за хвилину."
      />
      <ul className="grid grid-cols-3 gap-5">
        {list.map((book, index) => (
          <li key={book.id}>
            <BookCard
              book={book}
              tone={COVER_TONES[index % COVER_TONES.length] ?? COVER_TONES[0]}
              filled={
                book.units.filter((unit) => isFilled(units[unit.id])).length
              }
              used={usedBookIds.has(book.id)}
            />
          </li>
        ))}
        <li>
          <form
            onSubmit={addBook}
            noValidate
            className="flex h-full min-h-72 flex-col justify-center gap-4 rounded-card border-2 border-dashed border-line-control bg-surface-card/60 p-6"
          >
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"
            >
              <Plus className="size-6" strokeWidth={2.5} />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Додати свою книгу
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Якої немає в списку. Юніти й теми з’являться, коли ШІ прочитає
                її PDF.
              </p>
            </div>
            <Field label="Назва" htmlFor="new-book-title" error={error}>
              <TextInput
                id="new-book-title"
                icon={BookOpen}
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setError(undefined);
                }}
                placeholder="Наприклад: Academy Stars 3"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "new-book-title-error" : undefined}
                autoComplete="off"
              />
            </Field>
            <Button type="submit">Додати книгу</Button>
          </form>
        </li>
      </ul>
      {hiddenBooks.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          <span className="font-bold">Приховані:</span>
          {hiddenBooks.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() => setBookHidden(book.id, false)}
              className="rounded-full border-2 border-line bg-surface-card px-3 py-1 font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
            >
              {book.title} · повернути
            </button>
          ))}
        </div>
      )}
    </>
  );
};

const COVER_TONES = [
  { cover: "bg-brand-600", spine: "bg-brand-800", text: "text-white" },
  { cover: "bg-lime-300", spine: "bg-lime-700", text: "text-ink" },
  { cover: "bg-sky-100", spine: "bg-sky-700", text: "text-sky-700" },
  { cover: "bg-peach-100", spine: "bg-peach-700", text: "text-peach-700" },
] as const;

type BookCardProps = {
  book: Book;
  tone: (typeof COVER_TONES)[number];
  filled: number;
  used: boolean;
};

/** A book: its cover with the level number, how much is filled, open or delete. */
const BookCard = ({ book, tone, filled, used }: BookCardProps) => {
  const total = book.units.length;
  const share = total > 0 ? Math.round((filled / total) * 100) : 0;
  return (
    <article className="relative flex h-full min-h-72 flex-col overflow-hidden rounded-card border-2 border-line bg-surface-card transition-[transform,border-color] has-[a:hover]:-translate-y-0.5 has-[a:hover]:border-line-strong">
      <div
        aria-hidden="true"
        className={cn(
          "relative flex h-32 items-center justify-center",
          tone.cover,
        )}
      >
        <span className={cn("absolute inset-y-0 left-0 w-4", tone.spine)} />
        <span className={cn("font-display text-6xl font-bold", tone.text)}>
          {book.title.match(/\d+/)?.[0] ?? book.title.slice(0, 1).toUpperCase()}
        </span>
        {used && (
          <span className="absolute top-3 right-3 rounded-full bg-surface-card px-3 py-1 text-xs font-bold text-ink">
            У ваших групах
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h2>
            <Link
              href={`/teacher/books/${book.id}`}
              className="font-display text-xl font-bold text-ink after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:shadow-focus"
            >
              {book.title}
            </Link>
          </h2>
          <p className="text-sm text-ink-muted">
            {isOwnBook(book.id) ? "Моя книга" : book.publisher}
          </p>
        </div>
        {total === 0 ? (
          <p className="text-sm font-bold text-ink-muted">Юнітів ще немає</p>
        ) : (
          <div>
            <p className="mb-1.5 flex justify-between text-sm font-bold text-ink">
              <span>Заповнено юнітів</span>
              <span className="tabular-nums">
                {filled} з {total}
              </span>
            </p>
            <span
              aria-hidden="true"
              className="block h-2.5 overflow-hidden rounded-full bg-surface-muted"
            >
              <span
                className="block h-full rounded-full bg-lime-300"
                style={{ width: `${share}%` }}
              />
            </span>
          </div>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 border-t-2 border-line pt-3">
          <span
            aria-hidden="true"
            className="flex items-center gap-1 text-sm font-bold text-ink-brand"
          >
            Відкрити <ChevronRight className="size-4" strokeWidth={2.5} />
          </span>
          <DeleteBookButton book={book} className="relative z-10" />
        </div>
      </div>
    </article>
  );
};

export default BooksPage;
