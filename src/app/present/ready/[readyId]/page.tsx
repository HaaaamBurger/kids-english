import { Suspense } from "react";
import { ReadyLessonPresenter } from "./ready-lesson-presenter";

const ReadyPresentPage = () => (
  <Suspense fallback={null}>
    <ReadyLessonPresenter />
  </Suspense>
);

export default ReadyPresentPage;
