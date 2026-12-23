import { Suspense } from "react";
import { PasswordResetForm } from "./password-reset-form";

const ResetPasswordPage = () => (
  <Suspense fallback={null}>
    <PasswordResetForm />
  </Suspense>
);

export default ResetPasswordPage;
