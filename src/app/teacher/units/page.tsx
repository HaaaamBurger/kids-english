import { redirect } from "next/navigation";

/** Units now live inside each book: "Мої книги" → a book → its units. */
const UnitsPage = () => redirect("/teacher/books");

export default UnitsPage;
