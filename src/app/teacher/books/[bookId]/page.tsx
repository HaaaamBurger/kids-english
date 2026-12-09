import { Suspense } from "react";
import { BookView } from "./book-view";

const BookPage = () => (
  <Suspense fallback={null}>
    <BookView />
  </Suspense>
);

export default BookPage;
