"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { AccountCard } from "../_components/account-card";
import { ACCOUNT_ROUTES, RESET_TEXTS } from "../_components/account.constants";
import { usePasswordReset } from "./use-password-reset";

const PASSWORD_ID = "new-password";
const REPEAT_ID = "repeat-password";

export const PasswordResetForm = () => {
  const reset = usePasswordReset();

  return (
    <AccountCard icon={KeyRound} title={RESET_TEXTS.title}>
      <form onSubmit={reset.handleSubmit} noValidate className="mt-3 flex flex-col gap-4">
        <p className="text-ink-muted">{RESET_TEXTS.lead}</p>
        <Field label={RESET_TEXTS.password} htmlFor={PASSWORD_ID}>
          <TextInput
            id={PASSWORD_ID}
            type="password"
            icon={KeyRound}
            value={reset.password}
            onChange={(event) => reset.setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </Field>
        <Field label={RESET_TEXTS.repeat} htmlFor={REPEAT_ID} error={reset.error}>
          <TextInput
            id={REPEAT_ID}
            type="password"
            icon={KeyRound}
            value={reset.repeat}
            onChange={(event) => reset.setRepeat(event.target.value)}
            autoComplete="new-password"
            aria-invalid={Boolean(reset.error)}
            aria-describedby={reset.error ? `${REPEAT_ID}-error` : undefined}
          />
        </Field>
        <Button type="submit" disabled={reset.isBusy}>
          {reset.isBusy ? RESET_TEXTS.busy : RESET_TEXTS.submit}
        </Button>
        <Link href={ACCOUNT_ROUTES.cabinet} className="self-start text-sm font-bold text-ink-brand hover:underline">
          {RESET_TEXTS.toCabinet}
        </Link>
      </form>
    </AccountCard>
  );
};
