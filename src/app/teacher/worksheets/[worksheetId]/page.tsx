import { Suspense } from "react";
import { WorksheetEditor } from "./worksheet-editor";

const WorksheetPage = () => (
  <Suspense fallback={null}>
    <WorksheetEditor />
  </Suspense>
);

export default WorksheetPage;
