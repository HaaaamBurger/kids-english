import { Suspense } from "react";
import { Wardrobe } from "./wardrobe";

const WardrobePage = () => (
  <Suspense fallback={null}>
    <Wardrobe />
  </Suspense>
);

export default WardrobePage;
