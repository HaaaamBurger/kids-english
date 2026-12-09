import { Suspense } from "react";
import { OpenPersonalLink } from "./open-personal-link";

const PersonalLinkPage = () => (
  <Suspense fallback={null}>
    <OpenPersonalLink />
  </Suspense>
);

export default PersonalLinkPage;
