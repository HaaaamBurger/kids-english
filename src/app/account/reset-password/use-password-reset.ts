"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { resetPasswordAndSignIn } from "@/lib/auth-session";
import { isBackendErrorWithCode } from "@/lib/backend/backend-client";
import { BACKEND_ERROR_CODES } from "@/lib/backend/backend-config";
import { ACCOUNT_ROUTES, RESET_TEXTS, TOKEN_PARAM } from "../_components/account.constants";

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;

const findPasswordError = (password: string, repeat: string) => {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) return RESET_TEXTS.tooShort;
  return password === repeat ? "" : RESET_TEXTS.mismatch;
};

const resetErrorMessage = (error: unknown) =>
  isBackendErrorWithCode(error, BACKEND_ERROR_CODES.emailTokenInvalid) ? RESET_TEXTS.failed : RESET_TEXTS.fallback;

/** The new-password form behind the link from the letter; on success the teacher is in the cabinet. */
export const usePasswordReset = () => {
  const token = useSearchParams().get(TOKEN_PARAM) ?? "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState(token ? "" : RESET_TEXTS.failed);
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const inputError = findPasswordError(password, repeat);
    setError(inputError);
    if (inputError) return;
    setIsBusy(true);
    try {
      await resetPasswordAndSignIn(token, password);
      router.replace(ACCOUNT_ROUTES.cabinet);
    } catch (problem) {
      setError(resetErrorMessage(problem));
      setIsBusy(false);
    }
  };

  return { password, repeat, error, isBusy, setPassword, setRepeat, handleSubmit };
};
