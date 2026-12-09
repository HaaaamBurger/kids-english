import { Suspense } from "react";
import { UnitEditor } from "./unit-editor";

const UnitPage = () => (
  <Suspense fallback={null}>
    <UnitEditor />
  </Suspense>
);

export default UnitPage;
