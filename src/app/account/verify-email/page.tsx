import { Suspense } from "react";
import { EmailVerification } from "./email-verification";

const VerifyEmailPage = () => (
  <Suspense fallback={null}>
    <EmailVerification />
  </Suspense>
);

export default VerifyEmailPage;
