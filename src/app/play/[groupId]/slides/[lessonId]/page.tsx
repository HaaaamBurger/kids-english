import { Suspense } from "react";
import { HomeSlides } from "./home-slides";

const HomeSlidesPage = () => (
  <Suspense fallback={null}>
    <HomeSlides />
  </Suspense>
);

export default HomeSlidesPage;
