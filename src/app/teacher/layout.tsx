import { Suspense, type ReactNode } from "react";
import { CabinetHeader, CabinetHeaderBar } from "./_components/cabinet-header";
import { TeacherGate } from "./_components/teacher-gate";

/** The cabinet: a plain page with a light bar of tabs across the top. */
const TeacherLayout = ({ children }: { children: ReactNode }) => (
  <div className="relative isolate min-h-screen overflow-x-clip px-4 sm:px-6 pb-40 lg:px-[120px] 2xl:px-[160px]">
    <div className="mx-auto max-w-[1440px] pt-4">
      <div className="rounded-full bg-surface-card px-4 shadow-[0_10px_30px_-18px_rgb(36_27_51/0.35)] ring-1 ring-line sm:px-7">
        <Suspense fallback={<CabinetHeaderBar pathname="" />}>
          <CabinetHeader />
        </Suspense>
      </div>
      <main className="mt-8 min-w-0">
        <TeacherGate>{children}</TeacherGate>
      </main>
    </div>
  </div>
);

export default TeacherLayout;
