"use client";

import { MailCheck } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { AccountCard } from "../_components/account-card";
import { ACCOUNT_ROUTES, VERIFY_TEXTS } from "../_components/account.constants";
import { useEmailVerification } from "./use-email-verification";

export const EmailVerification = () => {
  const { hasFailed } = useEmailVerification();

  return (
    <AccountCard icon={MailCheck} title={VERIFY_TEXTS.title}>
      {hasFailed ? (
        <div role="alert" className="mt-3 flex flex-col gap-3 text-ink">
          <p>{VERIFY_TEXTS.failed}</p>
          <p className="text-sm text-ink-muted">{VERIFY_TEXTS.hint}</p>
          <ButtonLink href={ACCOUNT_ROUTES.cabinet} className="self-start">
            {VERIFY_TEXTS.toCabinet}
          </ButtonLink>
        </div>
      ) : (
        <p role="status" className="mt-3 text-ink-muted">
          {VERIFY_TEXTS.checking}
        </p>
      )}
    </AccountCard>
  );
};
