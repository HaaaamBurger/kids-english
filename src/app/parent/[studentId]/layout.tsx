import { Suspense, type ReactNode } from "react";
import { ParentShell } from "../_components/parent-shell";

const ParentChildLayout = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={null}>
    <ParentShell>{children}</ParentShell>
  </Suspense>
);

export default ParentChildLayout;
