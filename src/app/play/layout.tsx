import type { ReactNode } from "react";
import { PlayGate } from "./play-gate";

const PlayLayout = ({ children }: { children: ReactNode }) => (
  <PlayGate>{children}</PlayGate>
);

export default PlayLayout;
