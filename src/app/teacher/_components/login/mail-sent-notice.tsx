"use client";

import { LOGIN_TEXTS } from "./login.constants";
import { TextLinkButton } from "./text-link-button";
import type { TeacherLoginState } from "./use-teacher-login";

/** After sign-up or "forgot password": the letter is on its way. */
export const MailSentNotice = ({ login }: { login: TeacherLoginState }) => {
  const isSignUp = login.view === "sign-up-sent";
  const email = login.email.trim();

  return (
    <div role="status" className="mt-3 flex flex-col gap-3 text-ink">
      <p>{isSignUp ? LOGIN_TEXTS.signUpSent(email) : LOGIN_TEXTS.resetSent(email)}</p>
      <p className="text-sm text-ink-muted">{LOGIN_TEXTS.noLetter}</p>
      {login.notice && <p className="text-sm font-bold">{login.notice}</p>}
      {login.error && <p className="text-sm font-semibold text-ink-danger">{login.error}</p>}
      <div className="flex flex-wrap gap-4 text-sm">
        {isSignUp && (
          <TextLinkButton onClick={() => void login.resendVerification()} disabled={login.isBusy}>
            {LOGIN_TEXTS.resend}
          </TextLinkButton>
        )}
        <TextLinkButton onClick={() => login.openView("sign-in")}>{LOGIN_TEXTS.backToSignIn}</TextLinkButton>
      </div>
    </div>
  );
};
