import { Suspense } from "react";
import { StudentReport } from "./student-report";

const StudentPage = () => (
  <Suspense fallback={null}>
    <StudentReport />
  </Suspense>
);

export default StudentPage;
