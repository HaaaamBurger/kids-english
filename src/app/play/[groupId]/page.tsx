import { Suspense } from "react";
import { StudentWorld } from "./student-world";

const PlayPage = () => (
  <Suspense fallback={null}>
    <StudentWorld />
  </Suspense>
);

export default PlayPage;
