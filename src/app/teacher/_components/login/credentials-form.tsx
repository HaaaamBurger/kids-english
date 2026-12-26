"use client";

import { KeyRound, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { CREDENTIALS_TEXTS, LOGIN_TEXTS } from "./login.constants";
import { TextLinkButton } from "./text-link-button";
import type { TeacherLoginState } from "./use-teacher-login";

const EMAIL_ID = "teacher-email";
const PASSWORD_ID = "teacher-password";

type CredentialsFormProps = { login: TeacherLoginState; mode: "sign-in" | "sign-up" };

export const CredentialsForm = ({ login, mode }: CredentialsFormProps) => {
  const texts = CREDENTIALS_TEXTS[mode];

  return (
    <form onSubmit={login.submitCredentials} noValidate className="mt-3 flex flex-col gap-4">
      <p className="text-ink-muted">{texts.lead}</p>
      <Field label="Пошта" htmlFor={EMAIL_ID}>
        <TextInput
          id={EMAIL_ID}
          type="email"
          icon={Mail}
          value={login.email}
          onChange={(event) => login.changeEmail(event.target.value)}
          autoComplete="email"
          placeholder="name@example.com"
        />
      </Field>
      <Field label="Пароль" htmlFor={PASSWORD_ID} error={login.error}>
        <TextInput
          id={PASSWORD_ID}
          type="password"
          icon={KeyRound}
          value={login.password}
          onChange={(event) => login.changePassword(event.target.value)}
          autoComplete={texts.passwordAutocomplete}
          aria-invalid={Boolean(login.error)}
          aria-describedby={login.error ? `${PASSWORD_ID}-error` : undefined}
        />
      </Field>
      {login.isUnverified && (
        <TextLinkButton onClick={() => void login.resendVerification()} disabled={login.isBusy} className="self-start text-sm">
          {LOGIN_TEXTS.resend}
        </TextLinkButton>
      )}
      {login.notice && <p role="status" className="text-sm font-bold text-ink">{login.notice}</p>}
      <Button type="submit" disabled={login.isBusy}>
        {login.isBusy ? texts.busy : texts.submit}
      </Button>
      <CredentialsFooter login={login} mode={mode} />
    </form>
  );
};

const CredentialsFooter = ({ login, mode }: CredentialsFormProps) => {
  const texts = CREDENTIALS_TEXTS[mode];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
      <p>
        {texts.switchPrompt}{" "}
        <TextLinkButton onClick={() => login.openView(mode === "sign-in" ? "sign-up" : "sign-in")}>
          {texts.switchAction}
        </TextLinkButton>
      </p>
      {mode === "sign-in" && (
        <TextLinkButton onClick={() => login.openView("forgot")}>{LOGIN_TEXTS.forgotLink}</TextLinkButton>
      )}
    </div>
  );
};
