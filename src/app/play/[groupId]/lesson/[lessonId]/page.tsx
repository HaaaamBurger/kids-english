import { Suspense } from "react";
import { LessonRunner } from "./lesson-runner";

const LessonPage = () => (
  <Suspense fallback={null}>
    <LessonRunner />
  </Suspense>
);

export default LessonPage;
