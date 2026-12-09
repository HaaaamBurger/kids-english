"use client";

import { ClipboardPaste, Plus, Sparkles } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, TextArea } from "@/components/ui/field";
import { Toast } from "@/components/ui/toast";
import { findBook, isOwnBook, type Book } from "@/lib/catalog/books";
import {
  parseBookText,
  toUnitContents,
  unitIdFor,
  unitTitleFor,
  type ParsedUnit,
} from "@/lib/book-import";
import { matchGrammarTopic } from "@/lib/grammar-bank";
import { plural } from "@/lib/plural";
import {
  saveBook,
  saveUnits,
  useIsClient,
  useTeacherState,
  type OwnBook,
  type UnitContent,
} from "@/lib/teacher-store";
import { UnitCard } from "../../_components/unit-card";
import { PdfScan } from "./pdf-scan";
import { DeleteBookButton } from "../_components/delete-book-button";

export const BookView = () => {
  const { bookId } = useParams<{ bookId: string }>();
  const { books, units } = useTeacherState();
  const router = useRouter();
  const isClient = useIsClient();
  const [toastKey, setToastKey] = useState(0);
  const [toastText, setToastText] = useState("");

  if (!isClient) return null;
  const book = findBook(bookId, books);
  if (!book) {
    return (
      <PageHeader
        title="Книгу не знайдено"
        back={{ href: "/teacher/books", label: "Мої книги" }}
      />
    );
  }
  const ownBook = books.find((item) => item.id === book.id);
  const anyFilled = book.units.some((unit) => units[unit.id]);

  const addUnit = () => {
    if (!ownBook) return;
    const number = ownBook.units.length === 0 ? 1 : ownBook.units.length;
    saveBook({
      ...ownBook,
      units: [
        ...ownBook.units,
        { id: unitIdFor(ownBook.id, number), title: unitTitleFor(number) },
      ],
    });
  };

  return (
    <>
      <PageHeader
        title={book.title}
        description={
          isOwnBook(book.id)
            ? "Моя книга"
            : `${book.publisher} · юніти й теми уроків`
        }
        back={{ href: "/teacher/books", label: "Мої книги" }}
        actions={
          <DeleteBookButton
            book={book}
            onDeleted={() => router.push("/teacher/books")}
          />
        }
      />
      <div className="flex flex-col gap-6">
        <BookImport
          book={book}
          ownBook={ownBook}
          units={units}
          startOpen={!anyFilled}
          onSaved={(text) => {
            setToastText(text);
            setToastKey((key) => key + 1);
          }}
        />

        <section aria-labelledby="units-heading">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2
              id="units-heading"
              className="font-display text-xl font-bold text-ink"
            >
              Юніти
            </h2>
            {ownBook && (
              <Button variant="secondary" onClick={addUnit}>
                <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
                Додати юніт
              </Button>
            )}
          </div>
          {book.units.length === 0 ? (
            <Card className="p-6 text-ink-muted">
              Юнітів ще немає. Вставте зміст книги вище, і вони з’являться самі.
            </Card>
          ) : (
            <ul className="grid grid-cols-3 gap-4">
              {book.units.map((unit, index) => (
                <li key={unit.id}>
                  <UnitCard
                    unitId={unit.id}
                    unitTitle={unit.title}
                    content={units[unit.id]}
                    index={index}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {toastKey > 0 && <Toast key={toastKey} message={toastText} />}
    </>
  );
};

type BookImportProps = {
  book: Book;
  ownBook?: OwnBook;
  units: Record<string, UnitContent>;
  startOpen: boolean;
  onSaved: (text: string) => void;
};

/** Paste the contents and the word list; check the preview; fill every unit at once. */
const BookImport = ({
  book,
  ownBook,
  units,
  startOpen,
  onSaved,
}: BookImportProps) => {
  const [open, setOpen] = useState(startOpen);
  const [contents, setContents] = useState("");
  const [wordList, setWordList] = useState("");
  const [preview, setPreview] = useState<ParsedUnit[] | null>(null);
  const knownUnitNumbers = new Set(book.units.map((unit) => unit.id));
  // A catalog book has fixed units; parts that don't fit any of them are left out.
  const usable = (preview ?? []).filter(
    (unit) => ownBook || knownUnitNumbers.has(unitIdFor(book.id, unit.number)),
  );
  const skipped = (preview ?? []).length - usable.length;

  const read = () => setPreview(parseBookText(contents, wordList));

  const fill = () => {
    if (ownBook) {
      const existing = new Map(ownBook.units.map((unit) => [unit.id, unit]));
      usable.forEach((unit) => {
        const id = unitIdFor(ownBook.id, unit.number);
        if (!existing.has(id))
          existing.set(id, { id, title: unitTitleFor(unit.number) });
      });
      const ordered = [...existing.values()].toSorted(
        (a, b) =>
          Number(a.id.split("-u").at(-1)) - Number(b.id.split("-u").at(-1)),
      );
      saveBook({ ...ownBook, units: ordered });
    }
    saveUnits(toUnitContents(book.id, usable, units));
    const words = usable.reduce((sum, unit) => sum + unit.words.length, 0);
    onSaved(
      `Заповнено ${usable.length} ${plural(usable.length, "юніт", "юніти", "юнітів")}, ${words} ${plural(words, "слово", "слова", "слів")}.`,
    );
    setPreview(null);
    setContents("");
    setWordList("");
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-3 rounded-card border-2 border-dashed border-line-control bg-surface-card px-5 py-4 text-left font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <ClipboardPaste
          aria-hidden="true"
          className="size-5"
          strokeWidth={2.25}
        />
        Заповнити юніти з тексту книги: зміст і Word list
      </button>
    );
  }

  return (
    <Card className="p-6">
      <h2 className="font-display text-xl font-bold text-ink">
        Заповнити юніти з тексту книги
      </h2>
      <p className="mt-1 max-w-3xl text-sm text-ink-muted">
        Завантажте PDF, і ШІ прочитає потрібні сторінки. Або вставте зміст і
        Word list самі. Перед збереженням система все покаже.
      </p>
      <div className="mt-4">
        <PdfScan onResult={setPreview} />
      </div>
      <p className="mt-6 text-sm font-bold text-ink-muted">
        Або вставте текст самі:
      </p>
      <div className="mt-2 grid grid-cols-2 gap-4">
        <Field
          label="Зміст (Contents)"
          htmlFor="book-contents"
          hint="Unit 1 My home · 1.1 Rooms · There is / There are"
        >
          <TextArea
            id="book-contents"
            value={contents}
            onChange={(event) => {
              setContents(event.target.value);
              setPreview(null);
            }}
            placeholder={
              "Unit 1 My home\n1.1 Rooms in my house   There is / There are\n1.2 Where is it?   Prepositions of place"
            }
            className="min-h-56 font-mono text-sm"
            aria-describedby="book-contents-hint"
          />
        </Field>
        <Field
          label="Word list"
          htmlFor="book-words"
          hint="Слово й переклад у рядку: kitchen — кухня"
        >
          <TextArea
            id="book-words"
            value={wordList}
            onChange={(event) => {
              setWordList(event.target.value);
              setPreview(null);
            }}
            placeholder={"Unit 1\n1.1\nkitchen — кухня\nbedroom — спальня"}
            className="min-h-56 font-mono text-sm"
            aria-describedby="book-words-hint"
          />
        </Field>
      </div>
      <div className="mt-4 flex gap-3">
        <Button onClick={read} disabled={!contents.trim() && !wordList.trim()}>
          <Sparkles aria-hidden="true" className="size-5" strokeWidth={2.25} />
          Розібрати
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          Згорнути
        </Button>
      </div>

      {preview && (
        <div className="mt-6 flex flex-col gap-4" aria-live="polite">
          {usable.length === 0 ? (
            <p className="rounded-[16px] bg-peach-100 p-4 text-ink">
              Не знайшла жодного юніту. Перевірте, що в тексті є рядки на зразок
              «Unit 1 …» або «1.1 …».
            </p>
          ) : (
            <>
              <h3 className="font-display text-lg font-bold text-ink">
                Що знайшла
              </h3>
              {skipped > 0 && (
                <p className="text-sm text-ink-muted">
                  {skipped} {plural(skipped, "юніт", "юніти", "юнітів")} немає в
                  цій книзі, їх пропущу.
                </p>
              )}
              <ul className="grid grid-cols-2 gap-3">
                {usable.map((unit) => (
                  <PreviewUnit key={unit.number} unit={unit} />
                ))}
              </ul>
              <div className="flex items-center gap-3">
                <Button onClick={fill}>Заповнити юніти</Button>
                <p className="text-sm text-ink-muted">
                  Те, що ви вже вписали в юніти, залишиться. Нові слова й
                  граматика додадуться.
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </Card>
  );
};

const PreviewUnit = ({ unit }: { unit: ParsedUnit }) => (
  <li className="rounded-[16px] border-2 border-line p-4">
    <p className="font-display text-lg font-bold text-ink">
      {unitTitleFor(unit.number)}
      {unit.topic && (
        <span className="font-sans text-base font-semibold text-ink-muted">
          {" "}
          · {unit.topic}
        </span>
      )}
    </p>
    <p className="text-sm text-ink-muted">
      {unit.words.length} {plural(unit.words.length, "слово", "слова", "слів")}
    </p>
    {unit.sections.length > 0 && (
      <ul className="mt-2 flex flex-col gap-1.5 text-sm">
        {unit.sections.map((section) => {
          const words = unit.words.filter(
            (word) => word.section === section.code,
          ).length;
          const known = section.grammar
            ? matchGrammarTopic(section.grammar)
            : undefined;
          return (
            <li
              key={section.code}
              className="flex flex-wrap items-center gap-2"
            >
              <span className="font-bold text-ink tabular-nums">
                {section.code}
              </span>
              <span className="text-ink">{section.title || "Без назви"}</span>
              {section.grammar && (
                <Badge tone={known ? "lime" : "neutral"}>
                  {section.grammar}
                </Badge>
              )}
              {words > 0 && (
                <span className="text-ink-muted">· {words} сл.</span>
              )}
            </li>
          );
        })}
      </ul>
    )}
  </li>
);
