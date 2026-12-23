"use client";

import { Mail } from "lucide-react";
import { CredentialsForm } from "./credentials-form";
import { ForgotPasswordForm } from "./forgot-password-form";
import { GoogleSignInButton } from "./google-sign-in-button";
import { LOGIN_TITLES } from "./login.constants";
import { MailSentNotice } from "./mail-sent-notice";
import { useTeacherLogin, type TeacherLoginState } from "./use-teacher-login";

export const TeacherLogin = () => {
  const login = useTeacherLogin();

  return (
    <section
      aria-labelledby="login-heading"
      className="mx-auto mt-10 max-w-md rounded-card border-2 border-line bg-surface-card p-8"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
        <Mail aria-hidden="true" className="size-7" strokeWidth={2.25} />
      </span>
      <h1 id="login-heading" className="mt-4 font-display text-3xl font-bold text-ink">
        {LOGIN_TITLES[login.view]}
      </h1>
      <LoginBody login={login} />
    </section>
  );
};

const LoginBody = ({ login }: { login: TeacherLoginState }) => {
  if (login.view === "forgot") return <ForgotPasswordForm login={login} />;
  if (login.view === "sign-up-sent" || login.view === "reset-sent") return <MailSentNotice login={login} />;
  return (
    <>
      <GoogleSignInButton />
      <CredentialsForm login={login} mode={login.view} />
    </>
  );
};
