import { Suspense } from "react";
import { PracticeRunner } from "./practice-runner";

const PracticePage = () => (
  <Suspense fallback={null}>
    <PracticeRunner />
  </Suspense>
);

export default PracticePage;
