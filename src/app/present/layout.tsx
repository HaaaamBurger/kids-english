import type { ReactNode } from "react";
import { TeacherGate } from "../teacher/_components/teacher-gate";

/** Showing a lesson on the class screen is the teacher's: same sign-in as the cabinet. */
const PresentLayout = ({ children }: { children: ReactNode }) => (
  <TeacherGate>{children}</TeacherGate>
);

export default PresentLayout;
