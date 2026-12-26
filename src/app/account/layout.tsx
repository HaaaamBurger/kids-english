import type { ReactNode } from "react";
import { BackgroundDecor } from "@/components/background-decor";

/** Pages the teacher opens from our letters: outside the cabinet, which asks to sign in first. */
const AccountLayout = ({ children }: { children: ReactNode }) => (
  <div className="relative isolate min-h-screen px-4 pb-40 sm:px-6">
    <BackgroundDecor />
    <main className="mx-auto max-w-md pt-16">{children}</main>
  </div>
);

export default AccountLayout;
