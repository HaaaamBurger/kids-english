import type { ReactNode } from "react";
import { BackgroundDecor } from "@/components/background-decor";
import { TeacherGate } from "@/app/teacher/_components/teacher-gate";
import { SiteHeader } from "./_components/site-header";

/** The Library lives apart from the cabinet: its own floating header, no sidebar. */
const LibraryLayout = ({ children }: { children: ReactNode }) => (
  <div className="relative isolate min-h-screen px-8 pb-40">
    <BackgroundDecor />
    <div className="pt-3">
      <SiteHeader />
    </div>
    <main className="mx-auto mt-8 max-w-6xl">
      <TeacherGate>{children}</TeacherGate>
    </main>
  </div>
);

export default LibraryLayout;
