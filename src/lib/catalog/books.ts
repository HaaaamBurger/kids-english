export type Unit = { id: string; title: string };

export type Book = {
  id: string;
  title: string;
  publisher: string;
  units: Unit[];
};

/*
  Unit titles and word lists are not filled in yet: they will be entered
  from the teacher's own copy of the book. Only names and numbers live here.
*/
const numberedUnits = (bookId: string, count: number): Unit[] => [
  { id: `${bookId}-u0`, title: "Get started" },
  ...Array.from({ length: count }, (_, index) => ({
    id: `${bookId}-u${index + 1}`,
    title: `Unit ${index + 1}`,
  })),
];

export const BOOKS: Book[] = [
  {
    id: "go-getter-1",
    title: "Go Getter 1",
    publisher: "Pearson",
    units: numberedUnits("go-getter-1", 8),
  },
  {
    id: "go-getter-2",
    title: "Go Getter 2",
    publisher: "Pearson",
    units: numberedUnits("go-getter-2", 8),
  },
  {
    id: "go-getter-3",
    title: "Go Getter 3",
    publisher: "Pearson",
    units: numberedUnits("go-getter-3", 8),
  },
  {
    id: "go-getter-4",
    title: "Go Getter 4",
    publisher: "Pearson",
    units: numberedUnits("go-getter-4", 8),
  },
];

export const NO_BOOK_ID = "none";
export const CUSTOM_BOOK_ID = "custom";

/** A book the teacher added; same shape as the catalog's, kept in her data. */
type OwnBookLike = { id: string; title: string; units: Unit[] };

const fromOwn = (book: OwnBookLike): Book => ({
  ...book,
  publisher: "Моя книга",
});

/** Catalog books first, then the teacher's own. */
export const allBooks = (ownBooks: OwnBookLike[] = []): Book[] => [
  ...BOOKS,
  ...ownBooks.map(fromOwn),
];

export const findBook = (id: string, ownBooks: OwnBookLike[] = []) =>
  allBooks(ownBooks).find((book) => book.id === id);

/** Display name for a group's book, including a teacher's own one. */
export const bookTitle = (
  bookId: string,
  customBookTitle?: string,
  ownBooks: OwnBookLike[] = [],
) => {
  if (bookId === CUSTOM_BOOK_ID) return customBookTitle || "Свій підручник";
  return findBook(bookId, ownBooks)?.title ?? "Без підручника";
};

export const isOwnBook = (id: string) => id.startsWith("own-");
