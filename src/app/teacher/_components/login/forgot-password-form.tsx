"use client";

import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { LOGIN_TEXTS } from "./login.constants";
import { TextLinkButton } from "./text-link-button";
import type { TeacherLoginState } from "./use-teacher-login";

const EMAIL_ID = "forgot-email";

export const ForgotPasswordForm = ({ login }: { login: TeacherLoginState }) => (
  <form onSubmit={login.submitForgot} noValidate className="mt-3 flex flex-col gap-4">
    <p className="text-ink-muted">{LOGIN_TEXTS.forgotLead}</p>
    <Field label="Пошта" htmlFor={EMAIL_ID} error={login.error}>
      <TextInput
        id={EMAIL_ID}
        type="email"
        icon={Mail}
        value={login.email}
        onChange={(event) => login.changeEmail(event.target.value)}
        autoComplete="email"
        placeholder="name@example.com"
        aria-invalid={Boolean(login.error)}
        aria-describedby={login.error ? `${EMAIL_ID}-error` : undefined}
      />
    </Field>
    <Button type="submit" disabled={login.isBusy}>
      {login.isBusy ? LOGIN_TEXTS.forgotBusy : LOGIN_TEXTS.forgotSubmit}
    </Button>
    <TextLinkButton onClick={() => login.openView("sign-in")} className="self-start text-sm">
      {LOGIN_TEXTS.backToSignIn}
    </TextLinkButton>
  </form>
);
