"use client";

import { useState, type FormEvent } from "react";
import { signInTeacher, signUpTeacher } from "@/lib/auth-session";
import { requestPasswordResetEmail, resendVerificationEmail } from "@/lib/backend/auth-api";
import { isBackendErrorWithCode } from "@/lib/backend/backend-client";
import { BACKEND_ERROR_CODES } from "@/lib/backend/backend-config";
import { findCredentialsError, findEmailError, loginErrorMessage } from "./login-errors";
import {
  GOOGLE_FAILED_PARAM,
  GOOGLE_FAILED_VALUE,
  LOGIN_ERRORS,
  LOGIN_TEXTS,
  type LoginView,
} from "./login.constants";

// The form renders only in the browser (the gate waits for the session first), so window is there.
const initialError = () =>
  new URLSearchParams(window.location.search).get(GOOGLE_FAILED_PARAM) === GOOGLE_FAILED_VALUE
    ? LOGIN_ERRORS.google
    : "";

/** The teacher's sign-in page: which view is open, the fields, and the requests behind each button. */
export const useTeacherLogin = () => {
  const [view, setView] = useState<LoginView>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [notice, setNotice] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isUnverified, setIsUnverified] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (problem) {
      setIsUnverified(isBackendErrorWithCode(problem, BACKEND_ERROR_CODES.emailNotVerified));
      setError(loginErrorMessage(problem));
    } finally {
      setIsBusy(false);
    }
  };

  const submitCredentials = async (event: FormEvent) => {
    event.preventDefault();
    const credentials = { email: email.trim(), password };
    const inputError = findCredentialsError(credentials.email, password);
    setError(inputError);
    if (inputError) return;
    if (view === "sign-in") return run(() => signInTeacher(credentials));
    await run(async () => {
      await signUpTeacher(credentials);
      setView("sign-up-sent");
    });
  };

  const submitForgot = async (event: FormEvent) => {
    event.preventDefault();
    const inputError = findEmailError(email.trim());
    setError(inputError);
    if (inputError) return;
    await run(async () => {
      await requestPasswordResetEmail(email.trim());
      setView("reset-sent");
    });
  };

  const resendVerification = () =>
    run(async () => {
      await resendVerificationEmail(email.trim());
      setIsUnverified(false);
      setNotice(LOGIN_TEXTS.resent);
    });

  const openView = (next: LoginView) => {
    setView(next);
    setError("");
    setNotice("");
    setIsUnverified(false);
  };

  const changeEmail = (value: string) => {
    setEmail(value);
    setError("");
  };
  const changePassword = (value: string) => {
    setPassword(value);
    setError("");
  };

  return {
    view, email, password, error, notice, isBusy, isUnverified,
    changeEmail, changePassword, openView,
    submitCredentials, submitForgot, resendVerification,
  };
};

export type TeacherLoginState = ReturnType<typeof useTeacherLogin>;
