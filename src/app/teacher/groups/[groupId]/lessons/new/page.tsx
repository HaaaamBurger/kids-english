import { Suspense } from "react";
import { NewLessonForm } from "./_components/new-lesson-form";

const NewLessonPage = () => (
  <Suspense fallback={null}>
    <NewLessonForm />
  </Suspense>
);

export default NewLessonPage;
