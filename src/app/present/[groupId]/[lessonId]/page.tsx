import { Suspense } from "react";
import { LessonPresenter } from "./lesson-presenter";

const PresentPage = () => (
  <Suspense fallback={null}>
    <LessonPresenter />
  </Suspense>
);

export default PresentPage;
