import { Suspense } from "react";
import { DictionaryView } from "./_components/dictionary-view";

const DictionaryPage = () => (
  <Suspense fallback={null}>
    <DictionaryView />
  </Suspense>
);

export default DictionaryPage;
